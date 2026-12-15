#!/usr/bin/env node
// Bring a dev site up to date with the app files you changed, without a full migrate (minutes on a bench with many apps).
//   node kit/scripts/dev-sync.mjs --site <dev site> [--base <ref>] [--dry-run]      run in the app's bench checkout
// It reloads changed DocTypes, reports, print formats, pages and workspaces, and the app's fixtures, then clears the cache.
// Patches, new apps and install hooks need the real thing: it says so and changes nothing. Exit 0 done, 1 failed, 2 cannot
// run, 4 a full migrate is needed. A full migrate still belongs in the gate and before production.
import path from 'node:path';
import { git, run, exists } from '../lib/common.mjs';
import { changedFiles } from '../lib/changed.mjs';
import { appOf, devBench } from '../lib/site.mjs';

const args = process.argv.slice(2), val = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const die = (m, c = 2) => { console.error(`dev-sync: ${m}`); process.exit(c); };
const top = git(process.cwd(), 'rev-parse', '--show-toplevel').out || die('not inside a git repo');
const app = appOf(top) || die('not a Frappe app');
let bench, site, files;
try { ({ bench, site } = devBench(top, app, val('--site'))); ({ files } = changedFiles(top, val('--base'))); } catch (e) { die(e.message); }

const docs = [], full = []; let fixtures = false;
for (const f of files) {
  if (f === `${app}/patches.txt` || /\/(patches|setup)\/.*\.py$/.test(f) || /(^|\/)(install|uninstall)\.py$/.test(f) || f === `${app}/modules.txt`) { full.push(f); continue; }
  if (f.startsWith(`${app}/fixtures/`) && f.endsWith('.json')) { fixtures = true; continue; }
  // <app>/<module>/<kind>/<name>/<name>.json; a child folder such as custom/ needs a migrate
  const m = f.match(/^[^/]+\/([a-z0-9_]+)\/([a-z0-9_]+)\/([a-z0-9_]+)\/\3\.json$/);
  if (m) { if (exists(path.join(top, f))) docs.push(m.slice(1)); else full.push(`${f} (deleted)`); } else if (/\/custom\/.*\.json$/.test(f)) full.push(f);
}
if (full.length || docs.length > 25) { console.log(`dev-sync: a full migrate is needed: ${full.length ? full.slice(0, 5).join(', ') : `${docs.length} documents changed`}\nbench --site ${site} migrate --skip-search-index`); process.exit(4); }
// child tables first, so a parent finds its table
const order = (d) => (d[1] === 'doctype' && /"istable":\s*1/.test(git(top, 'show', `:${app}/${d[0]}/doctype/${d[2]}/${d[2]}.json`).out) ? 0 : 1);
const steps = [...docs.sort((a, b) => order(a) - order(b)).map((d) => [`${d[1]} ${d[2]}`, ['--site', site, 'reload-doc', ...d]])];
if (fixtures) steps.push([`fixtures of ${app}`, ['--site', site, 'execute', 'frappe.utils.fixtures.sync_fixtures', '--kwargs', JSON.stringify({ app })]]);
if (!steps.length) { console.log('dev-sync: nothing to sync; code changes need only a cache clear or a restart'); process.exit(0); }
steps.push(['cache', ['--site', site, 'clear-cache']]);
const t0 = Date.now();
for (const [what, a] of steps) {
  if (args.includes('--dry-run')) { console.log(`- bench ${a.join(' ')}`); continue; }
  const r = run('bench', a, { cwd: bench, timeout: 600000 });
  if (r.code) die(`${what} failed:\n${(r.err || r.out).split('\n').slice(-8).join('\n')}`, 1);
}
console.log(`dev-sync: ${args.includes('--dry-run') ? 'would sync' : 'synced'} ${steps.length - 1} item(s) on ${site}${args.includes('--dry-run') ? '' : ` in ${Math.round((Date.now() - t0) / 1000)} s`}`);
