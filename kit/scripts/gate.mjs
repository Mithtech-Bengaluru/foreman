#!/usr/bin/env node
// Run the project's gate (.claude/gate, else the npm "gate" script) and record a pass for the current commit.
//   node kit/scripts/gate.mjs [--gate "<cmd>"] [--reuse | --status] [--verbose]
// Prints one line on a pass and only the failures otherwise; the full output is in the git folder (kit-gate.log).
// --verbose: show the output as it runs.
// --reuse: skip the run when the same command passed on this commit, less than 2 hours ago, with a clean tree.
// --status: print the last recorded pass of this checkout and run nothing (exit 1 when HEAD has none).
// The guard lets a deploy run without a prompt only after a fresh pass (rule E08).
// The gate runs inside a machine-wide heavy slot (rule P01), so parallel sessions queue instead of overloading the machine.
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { runLogged, summary, failures } from '../lib/quiet.mjs';
import { repoInfo, stampGate, freshGate, readStamp, g } from '../lib/git.mjs';
import { acquire, release, slotCount } from '../lib/slots.mjs';
import { findGate } from './ship.mjs';

const args = process.argv.slice(2);
const i = args.indexOf('--gate');
const info = repoInfo(process.cwd());
if (!info) { console.error('gate: not inside a git repo'); process.exit(1); }
if (args.includes('--status')) {
  const s = readStamp(info.dir), here = s?.head === g(info.dir, 'rev-parse', 'HEAD').out;
  console.log(s ? `gate: PASS on ${s.head.slice(0, 7)} at ${s.at}${here ? ' (current commit)' : '; HEAD has moved since'}` : 'gate: no pass recorded');
  process.exit(here ? 0 : 1);
}
const gate = findGate(info.dir, i >= 0 ? args[i + 1] : null);
if (!gate) { console.error('gate: none defined; add .claude/gate or an npm "gate" script, or pass --gate "<cmd>"'); process.exit(1); }
console.log(`gate (${gate.from}): ${gate.cmd}`);
if (args.includes('--reuse')) { const at = freshGate(info.dir, gate.cmd); if (at) { console.log(`gate: PASS reused from ${at} for this commit`); process.exit(0); } }
// already inside a slot (slot.mjs or a parent gate): do not take a second one
const lock = process.env.MITHTECH_SLOT ? null : await acquire('heavy', { label: `gate ${info.dir.split(/[\\/]/).pop()}`, onWait: (h) => console.log(`gate: waiting for a heavy slot (${h.length}/${slotCount()} in use)`) });
const log = path.join(info.gitDir, 'kit-gate.log');
const opts = { cwd: info.dir, env: { ...process.env, CARGO_BUILD_JOBS: process.env.CARGO_BUILD_JOBS || '4', MITHTECH_SLOT: lock || process.env.MITHTECH_SLOT } };
const r = args.includes('--verbose') ? { code: spawnSync(gate.cmd, { ...opts, shell: true, stdio: 'inherit' }).status ?? 1, text: '' } : runLogged(gate.cmd, log, opts);
release(lock);
const where = args.includes('--verbose') ? '' : `log: ${log}`;
if (r.code !== 0) { if (r.text) console.log(failures(r.text)); console.error(`gate: FAILED (exit ${r.code}); no pass recorded${where ? ` (${where})` : ''}`); process.exit(r.code); }
const st = stampGate(info.dir, gate.cmd);
console.log(`gate: PASS recorded for ${st.head.slice(0, 7)}${[summary(r.text), r.secs === undefined ? '' : `${r.secs} s`, where].filter(Boolean).map((x) => `, ${x}`).join('')}`);
