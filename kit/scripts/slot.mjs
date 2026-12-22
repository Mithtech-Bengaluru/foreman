#!/usr/bin/env node
// Run a heavy command (full gate, Rust build, full test suite) inside a machine-wide slot (rule P01).
//   node kit/scripts/slot.mjs run [--pool heavy] [--label <unit>] -- <command ...>
//   node kit/scripts/slot.mjs run --site <site> [--wait <minutes>] -- <command ...>   one run per Frappe test site (default 10 minutes)
//   node kit/scripts/slot.mjs status [--pool heavy | --site <site>]
// Slots: `heavySlots` in ~/.claude/foreman.local.json (default 2). The command waits for a free slot,
// runs in the foreground with CARGO_BUILD_JOBS set, and frees the slot when it ends (also on Ctrl-C).
import { spawn } from 'node:child_process';
import { acquire, release, holders, slotCount } from '../lib/slots.mjs';
import { IS_WIN, winQuote } from '../lib/common.mjs';
import { takeSite, sitePool } from '../lib/sitepool.mjs';

const argv = process.argv.slice(2);
const sep = argv.indexOf('--');
const opts = sep >= 0 ? argv.slice(0, sep) : argv;
const cmd = sep >= 0 ? argv.slice(sep + 1) : [];
const val = (k, d) => { const i = opts.indexOf(k); return i >= 0 ? opts[i + 1] : d; };
const site = val('--site'), pool = site ? sitePool(site) : val('--pool', 'heavy');

if (opts[0] === 'status') {
  const h = holders(pool);
  console.log(`${pool}: ${h.length}/${site ? 1 : slotCount()} slot(s) in use`);
  for (const x of h) console.log(`- pid ${x.pid} ${x.label || ''} since ${x.since}`);
  process.exit(0);
}
if (opts[0] !== 'run' || !cmd.length) { console.error('usage: node kit/scripts/slot.mjs run [--pool heavy | --site <site>] [--label x] -- <command>  |  status'); process.exit(2); }

const label = val('--label', process.cwd().split(/[\\/]/).slice(-2).join('/'));
const minutes = Number(val('--wait', 10));
const lock = site ? await takeSite([site], { label, waitMs: (Number.isFinite(minutes) ? minutes : 10) * 6e4, onWait: () => console.error(`slot: waiting for ${site}`) }).then((x) => x.lock, (e) => { console.error(`slot: ${e.message}`); process.exit(2); }) : await acquire(pool, {
  label,
  onWait: (h) => console.error(`slot: waiting for a ${pool} slot (${h.length}/${slotCount()} in use: ${h.map((x) => x.label || x.pid).join(', ')})`),
});
const free = () => release(lock);
process.on('exit', free);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { free(); process.exit(130); });
const env = { ...process.env, CARGO_BUILD_JOBS: process.env.CARGO_BUILD_JOBS || '4', ...(site ? {} : { FOREMAN_SLOT: lock }) }; // a site lock is not a heavy slot
const child = spawn(cmd.length === 1 || !IS_WIN ? cmd[0] : winQuote(cmd[0]),cmd.length === 1 ? [] : IS_WIN ? cmd.slice(1).map(winQuote) : cmd.slice(1), { stdio: 'inherit', env, shell: cmd.length === 1 || IS_WIN });
child.on('close', (code) => { free(); process.exit(code ?? 1); });
