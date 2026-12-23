#!/usr/bin/env node
// Run the project's gate (.claude/gate, else the npm "gate" script) and record a pass for the current commit.
//   node kit/scripts/gate.mjs [--gate "<cmd>"] [--reuse | --status] [--verbose]
// Prints one line on a pass and only the failures otherwise; the full output is in the git folder (kit-gate.log).
// No gate declared: it runs the lint, type and test commands the repo already names (lib/derive.mjs). That pass
// does not unlock a deploy. --init writes the command to .claude/gate so you can edit it.
// A pass is recorded only when the tested code is the commit: no uncommitted changes, and no new commit during the run.
// After a pass it lists findings on changed lines (lib/checks.mjs). Findings never fail the gate.
// --verbose: show the output as it runs.
// --reuse: skip the run when the same command passed on this commit, less than 2 hours ago, with a clean tree.
// --status: print the last recorded pass of this checkout and run nothing (exit 1 when HEAD has none).
// --escaped <kind> "<one line>": record a bug found after the gate passed (kinds in lib/runs.mjs); runs nothing.
// The guard lets a deploy run without a prompt only after a fresh pass (rule E08).
// The gate runs inside a machine-wide heavy slot (rule P01), so parallel sessions queue instead of overloading the machine.
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { runLogged, runLoggedAsync, summary, failures } from '../lib/quiet.mjs';
import { repoInfo, treeState, recordPass, freshGate, readStamp, g } from '../lib/git.mjs';
import { acquire, release, slotCount } from '../lib/slots.mjs';
import { findGate } from './ship.mjs';
import fs from 'node:fs';
import { localConfig } from '../lib/common.mjs';
import { record, recordEscaped } from '../lib/runs.mjs';
import { deriveGate } from '../lib/derive.mjs';
import { checkChanged, report } from '../lib/checks.mjs';

const args = process.argv.slice(2);
const i = args.indexOf('--gate');
const info = repoInfo(process.cwd());
if (!info) { console.error('gate: not inside a git repo'); process.exit(1); }
if (args[0] === '--escaped') { try { recordEscaped(args[1], args[2], path.basename(info.dir)); console.log(`gate: recorded an escaped bug (${args[1]})`); process.exit(0); } catch (e) { console.error(`gate: ${e.message}`); process.exit(1); } }
if (args.includes('--status')) {
  const s = readStamp(info.dir), here = s?.head === g(info.dir, 'rev-parse', 'HEAD').out;
  console.log(s ? `gate: PASS on ${s.head.slice(0, 7)} at ${s.at}${here ? ' (current commit)' : '; HEAD has moved since'}` : 'gate: no pass recorded');
  process.exit(here ? 0 : 1);
}
const own = findGate(info.dir, i >= 0 ? args[i + 1] : null), gate = own || deriveGate(info.dir, localConfig());
if (!gate.cmd) { console.error(`gate: none defined, ${gate.why}; add .claude/gate or an npm "gate" script, or pass --gate "<cmd>"`); process.exit(1); }
if (args.includes('--init')) {
  if (own) { console.log(`gate: already defined (${own.from}): ${own.cmd}`); process.exit(0); }
  fs.mkdirSync(path.join(info.dir, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(info.dir, '.claude', 'gate'), `# The full test command of this repo. The first line that is not a comment runs.\n${gate.cmd}\n`);
  console.log(`gate: wrote .claude/gate: ${gate.cmd}`); process.exit(0);
}
console.log(`gate (${gate.from}): ${gate.cmd}`);
if (args.includes('--reuse')) { const at = freshGate(info.dir, gate.cmd); if (at) { console.log(`gate: PASS reused from ${at} for this commit`); process.exit(0); } }
// already inside a slot (slot.mjs or a parent gate): do not take a second one
const lock = process.env.FOREMAN_SLOT ? null : await acquire('heavy', { label: `gate ${info.dir.split(/[\\/]/).pop()}`, onWait: (h) => console.log(`gate: waiting for a heavy slot (${h.length}/${slotCount()} in use)`) });
const log = path.join(info.gitDir, 'kit-gate.log');
const opts = { cwd: info.dir, env: { ...process.env, CARGO_BUILD_JOBS: process.env.CARGO_BUILD_JOBS || '4', FOREMAN_SLOT: lock || process.env.FOREMAN_SLOT } };
async function staged(stages) {
  let text = '', secs = 0;
  for (const [k, stage] of stages.entries()) {
    const rs = k ? [] : await Promise.all(stage.map((c, i) => runLoggedAsync(c, `${log}.${i}`, opts)));
    if (k) for (const c of stage) { const x = await runLoggedAsync(c, `${log}.t`, opts); rs.push(x); if (x.code) break; }
    text += rs.map((x, i) => `$ ${stage[i]}\n${x.text}`).join('\n'); secs += k ? rs.reduce((s, x) => s + x.secs, 0) : Math.max(0, ...rs.map((x) => x.secs));
    const bad = rs.find((x) => x.code); fs.writeFileSync(log, text);
    if (bad) return { code: bad.code, text: rs.filter((x) => x.code).map((x) => x.text).join('\n'), secs };
  }
  return { code: 0, text, secs };
}
const before = treeState(info.dir);
const r = gate.stages && !args.includes('--verbose') ? await staged(gate.stages) : args.includes('--verbose') ? { code: spawnSync(gate.cmd, { ...opts, shell: true, stdio: 'inherit' }).status ?? 1, text: '' } : runLogged(gate.cmd, log, opts);
release(lock);
record({ kind: 'Full gate', project: path.basename(info.dir), what: gate.from, ok: r.code === 0, secs: r.secs || 0 });
const where = args.includes('--verbose') ? '' : `log: ${log}`;
if (r.code !== 0) { if (r.text) console.log(failures(r.text)); console.error(`gate: FAILED (exit ${r.code}); no pass recorded${where ? ` (${where})` : ''}`); console.error(`gate: if the user may be away, send one PushNotification: "${path.basename(info.dir)}: gate failed" and the first failure`); process.exit(r.code); }
const { stamp: st, why } = recordPass(info.dir, gate.cmd, gate.derived, before);
console.log(`gate: PASS ${st ? `recorded for ${st.head.slice(0, 7)}` : `but not recorded: ${why}`}${[summary(r.text), r.secs === undefined ? '' : `${r.secs} s`, where].filter(Boolean).map((x) => `, ${x}`).join('')}`);
try {
  const c = checkChanged(info.dir);
  if (c.found.length) { console.log(`changed lines: ${c.found.length} finding(s) to look at (they do not fail the gate)`); for (const l of report(c, 10)) console.log(l); }
} catch { /* the checks are extra: a pass stays a pass */ }
