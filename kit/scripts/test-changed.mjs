#!/usr/bin/env node
// Run only the tests that belong to the changed files. Picks the runner per package: Vitest, Jest, Cargo, pytest or Frappe.
//   node kit/scripts/test-changed.mjs [--base <ref>] [--site <dev site>] [--dry-run]
// Changed files: everything since the base, committed or not. Base: --base, else feat/<slug> on a unit/<slug>/<unit>
// branch, else where the branch left the default branch, else HEAD.
// Exit 0 pass, 1 a test failed, 2 cannot run, 3 no test belongs to the changed files.
// This is not the gate: the full suite still runs before a push.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { KIT, git, exists, readText, readJSON, localConfig, findUp, IS_WIN } from '../lib/common.mjs';
import { runLogged, summary, failures } from '../lib/quiet.mjs';

const args = process.argv.slice(2);
const val = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const die = (m, c = 2) => { console.error(`test-changed: ${m}`); process.exit(c); };
const top = git(process.cwd(), 'rev-parse', '--show-toplevel').out || die('not inside a git repo');
const lines = (s) => s.split('\n').filter(Boolean);
const ok = (ref) => git(top, 'rev-parse', '--verify', '--quiet', `${ref}^{commit}`).code === 0;

function findBase() {
  if (val('--base')) return ok(val('--base')) ? val('--base') : die(`unknown base ${val('--base')}`);
  const cur = git(top, 'rev-parse', '--abbrev-ref', 'HEAD').out, unit = cur.match(/^unit\/([^/]+)\//);
  if (unit && ok(`feat/${unit[1]}`)) return `feat/${unit[1]}`;
  const main = git(top, 'symbolic-ref', '--short', 'refs/remotes/origin/HEAD').out || 'main';
  return cur !== main.replace(/^origin\//, '') && ok(main) ? main : 'HEAD';
}
const ref = findBase();
const base = git(top, 'merge-base', 'HEAD', ref).out || ref;
const diff = git(top, '-c', 'core.quotePath=false', 'diff', '--name-only', '--no-renames', base);
if (diff.code !== 0) die(`cannot compare with ${ref}: ${diff.err.split('\n')[0]}`);
const changed = [...new Set([...lines(diff.out), ...lines(git(top, '-c', 'core.quotePath=false', 'ls-files', '--others', '--exclude-standard').out)])].sort();
if (!changed.length) { console.log('test-changed: no changed files'); process.exit(0); }

const up = (file, name) => { let d = path.dirname(path.join(top, file)); for (;;) { if (exists(path.join(d, name))) return d; if (d === top || path.dirname(d) === d) return null; d = path.dirname(d); } };
const bin = (dir, name) => { let d = dir; for (;;) { const p = path.join(d, 'node_modules', '.bin', IS_WIN ? `${name}.cmd` : name); if (exists(p)) return p; if (d === top || path.dirname(d) === d) return null; d = path.dirname(d); } };
const jobs = new Map(), none = [], full = [];
const add = (key, make, item) => { if (!jobs.has(key)) jobs.set(key, { ...make(), items: new Set() }); if (item) jobs.get(key).items.add(item); };
const tracked = lines(git(top, '-c', 'core.quotePath=false', 'ls-files', '--cached', '--others', '--exclude-standard').out);

// Frappe: the app package holds hooks.py. A module is tested by test files beside it or named after it.
const hooks = tracked.find((f) => /^[^/]+\/hooks\.py$/.test(f)), app = hooks && hooks.split('/')[0];
const pyTests = (f) => {
  const b = path.basename(f, '.py'), dir = path.dirname(f);
  if (/^test_.*\.py$|_test\.py$/.test(path.basename(f))) return exists(path.join(top, f)) ? [f] : [];
  return tracked.filter((t) => /(^|\/)test_[^/]*\.py$/.test(t) && exists(path.join(top, t)) && (path.dirname(t) === dir && /\/doctype\//.test(f) || [`test_${b}.py`].includes(path.basename(t))));
};

for (const f of changed) {
  const name = path.basename(f), gone = !exists(path.join(top, f));
  if (/^(package\.json|Cargo\.toml|pyproject\.toml|conftest\.py|hooks\.py|patches\.txt)$|lock(\.ya?ml|\.json)?$|\.config\.[cm]?[jt]s$/.test(name)) { full.push(f); continue; }
  if (/\.([cm]?[jt]sx?|vue|svelte)$/.test(name)) {
    const dir = up(f, 'package.json');
    const p = dir && readJSON(path.join(dir, 'package.json'), {}), deps = { ...p?.dependencies, ...p?.devDependencies };
    const runner = dir && (bin(dir, 'vitest') && (deps.vitest || /vitest/.test(p.scripts?.test || '')) ? 'vitest' : bin(dir, 'jest') && (deps.jest || /jest/.test(p.scripts?.test || '')) ? 'jest' : null);
    if (!runner || gone) { none.push(f); continue; }
    add(`${runner}:${dir}`, () => ({ runner, dir, cmd: (i) => [bin(dir, runner), ...(runner === 'vitest' ? ['related', '--run', '--passWithNoTests'] : ['--passWithNoTests', '--findRelatedTests']), ...i] }), path.join(top, f));
  } else if (/\.rs$/.test(name)) {
    const dir = up(f, 'Cargo.toml'), pkg = dir && (readText(path.join(dir, 'Cargo.toml')).match(/\[package\][^[]*?\bname\s*=\s*"([^"]+)"/) || [])[1];
    if (!pkg) { none.push(f); continue; }
    add('cargo', () => ({ runner: 'cargo', dir: top, cmd: (i) => ['cargo', 'test', '-q', ...i.flatMap((x) => ['-p', x])] }), pkg);
  } else if (/\.py$/.test(name)) {
    const ts = pyTests(f);
    if (!ts.length) { none.push(f); continue; }
    if (app) for (const t of ts) add(`frappe:${t}`, () => ({ runner: 'frappe', module: t.replace(/\.py$/, '').split('/').join('.') }));
    else for (const t of ts) add('pytest', () => ({ runner: 'pytest', dir: top, cmd: (i) => [...(exists(path.join(top, 'uv.lock')) ? ['uv', 'run'] : []), 'python3', '-m', 'pytest', '-q', ...i] }), t);
  } else if (/\.(json|html|css|go|dart)$/.test(name)) none.push(f);
}

// Frappe tests run on the bench's own checkout and a dev site; anything else would test other code or real data
if ([...jobs.values()].some((j) => j.runner === 'frappe')) {
  const cfg = localConfig(), R = readJSON(path.join(KIT, 'hooks', 'guard-rules.json'), {});
  const apps = findUp(top, 'sites/apps.txt'), bench = apps && path.dirname(path.dirname(apps));
  const own = bench && exists(path.join(bench, 'apps', app)) && fs.realpathSync(path.join(bench, 'apps', app)) === fs.realpathSync(top);
  if (!own) die(`bench would test apps/${app}, not this checkout (${top}). Run it in the bench's own checkout.`);
  const dev = cfg.devSites || [], site = val('--site') || (dev.length === 1 ? dev[0] : null);
  if (!site) die('name a dev site: --site <site>');
  if ([...(R.protectedSites || []), ...(cfg.protectedSites || [])].includes(site)) die(`${site} is a protected site (real data)`);
  if (!new RegExp(R.devSitePattern, 'i').test(site) && !dev.includes(site)) die(`${site} is not a dev site`);
  for (const j of jobs.values()) if (j.runner === 'frappe') { j.dir = bench; j.cmd = () => ['bench', '--site', site, 'run-tests', '--app', app, '--module', j.module]; }
}

const runners = [...new Set([...jobs.values()].map((j) => j.runner))];
console.log(`test-changed: ${changed.length} file(s) changed since ${ref}; runner: ${runners.join(', ') || 'none'}`);
if (args.includes('--dry-run')) { for (const j of jobs.values()) console.log(`- (${path.relative(top, j.dir) || '.'}) ${j.cmd([...j.items]).map((x) => (path.isAbsolute(x) ? path.relative(j.dir, x) : x)).join(' ')}`); }
let failed = 0, n = 0, ran = 0, blocked = 0;
if (!args.includes('--dry-run')) for (const j of jobs.values()) {
  const log = path.join(os.tmpdir(), `kit-test-changed-${process.pid}-${n++}.log`);
  const r = runLogged(j.cmd([...j.items]), log, { cwd: j.dir, shell: IS_WIN });
  const where = path.relative(top, j.dir);
  const what = j.module || `${j.runner}${where ? ` (${where})` : ''}`;
  if (/No module named pytest|command not found|ENOENT/.test(r.text) && !summary(r.text)) { blocked++; console.log(`CANNOT RUN  ${what}: ${r.text.trim().split('\n').pop()}\n  tests: ${[...j.items].slice(0, 5).join(', ') || what}`); fs.rmSync(log, { force: true }); continue; }
  if (r.code === 0 && /No test files found|No tests found|no tests ran/i.test(r.text)) { none.push(...[...j.items].map((x) => (path.isAbsolute(x) ? path.relative(top, x) : x))); fs.rmSync(log, { force: true }); continue; }
  ran++;
  if (r.code === 0) { console.log(`PASS  ${what}: ${summary(r.text) || 'ok'} (${r.secs} s)`); fs.rmSync(log, { force: true }); }
  else { failed++; console.log(`FAIL  ${what} (exit ${r.code}, ${r.secs} s)\n${failures(r.text)}\nFull log: ${log}`); }
}
if (none.length) console.log(`no test found for: ${none.slice(0, 10).join(', ')}${none.length > 10 ? ` and ${none.length - 10} more` : ''}`);
if (full.length) console.log(`needs the full suite: ${full.slice(0, 10).join(', ')}`);
process.exit(failed ? 1 : blocked ? 2 : args.includes('--dry-run') ? (jobs.size ? 0 : 3) : ran ? 0 : 3);
