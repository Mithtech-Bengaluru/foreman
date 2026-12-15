#!/usr/bin/env node
// Run only the tests that belong to the changed files. Picks the runner per package: Vitest, Jest, Cargo, pytest or Frappe.
//   node kit/scripts/test-changed.mjs [--base <ref>] [--site <dev site>] [--failfast] [--again] [--dry-run]
// Runners work side by side. A run that passed on exactly the same code in the last 2 hours is not repeated (--again).
// Changed files: everything since the base, committed or not. Base: --base, else feat/<slug> on a unit/<slug>/<unit>
// branch, else the default branch on the remote, else HEAD.
// Exit 0 pass, 1 a test failed, 2 cannot run, 3 no test belongs to the changed files.
// This is not the gate: the full suite still runs before a push.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { run, git, exists, readText, readJSON, IS_WIN } from '../lib/common.mjs';
import { devBench } from '../lib/site.mjs';
import { record, state, stillGood } from '../lib/runs.mjs';
import { changedFiles, lines } from '../lib/changed.mjs';
import { runLoggedAsync, summary, failures } from '../lib/quiet.mjs';

const args = process.argv.slice(2);
const val = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const die = (m, c = 2) => { console.error(`test-changed: ${m}`); process.exit(c); };
const top = git(process.cwd(), 'rev-parse', '--show-toplevel').out || die('not inside a git repo');
let ref, changed;
try { ({ ref, files: changed } = changedFiles(top, val('--base'))); } catch (e) { die(e.message); }
if (!changed.length) { console.log('test-changed: no changed files'); process.exit(0); }

const up = (file, name) => { let d = path.dirname(path.join(top, file)); for (;;) { if (exists(path.join(d, name))) return d; if (d === top || path.dirname(d) === d) return null; d = path.dirname(d); } };
const bin = (dir, name) => { let d = dir; for (;;) { const p = path.join(d, 'node_modules', '.bin', IS_WIN ? `${name}.cmd` : name); if (exists(p)) return p; if (d === top || path.dirname(d) === d) return null; d = path.dirname(d); } };
// cargo-nextest is faster but skips doc tests; the gate still runs those
let nx; const nextest = () => (nx ??= run('cargo', ['nextest', '--version']).code === 0);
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
    add('cargo', () => ({ runner: 'cargo', dir: top, cmd: (i) => ['cargo', ...(nextest() ? ['nextest', 'run', '--no-tests=pass'] : ['test', '-q']), ...i.flatMap((x) => ['-p', x])] }), pkg);
  } else if (/\.py$/.test(name)) {
    const ts = pyTests(f);
    if (!ts.length) { none.push(f); continue; }
    if (app) for (const t of ts) add(`frappe:${t}`, () => ({ runner: 'frappe', module: t.replace(/\.py$/, '').split('/').join('.') }));
    else for (const t of ts) add('pytest', () => ({ runner: 'pytest', dir: top, cmd: (i) => [...(exists(path.join(top, 'uv.lock')) ? ['uv', 'run'] : []), 'python3', '-m', 'pytest', '-q', ...i] }), t);
  } else if (/\.(json|html|css|go|dart)$/.test(name)) none.push(f);
}

// Frappe tests run on the bench's own checkout and a dev site; anything else would test other code or real data
if ([...jobs.values()].some((j) => j.runner === 'frappe')) {
  let bench, site;
  try { ({ bench, site } = devBench(top, app, val('--site'))); } catch (e) { die(e.message); }
  let first = true;
  for (const j of jobs.values()) if (j.runner === 'frappe') { j.dir = bench; const skip = first ? [] : ['--skip-before-tests']; first = false; j.cmd = () => ['bench', '--site', site, 'run-tests', '--app', app, '--module', j.module, ...skip]; } // the app's test setup runs once, not per module
}

const runners = [...new Set([...jobs.values()].map((j) => j.runner))];
console.log(`test-changed: ${changed.length} file(s) changed since ${ref}; runner: ${runners.join(', ') || 'none'}`);
if (args.includes('--dry-run')) { for (const j of jobs.values()) console.log(`- (${path.relative(top, j.dir) || '.'}) ${j.cmd([...j.items]).map((x) => (path.isAbsolute(x) ? path.relative(j.dir, x) : x)).join(' ')}`); }
let failed = 0, n = 0, ran = 0, blocked = 0;
const st = args.includes('--dry-run') ? '' : state(top), again = args.includes('--again');
async function one(j) {
  const log = path.join(os.tmpdir(), `kit-test-changed-${process.pid}-${n++}.log`), cmd = j.cmd([...j.items]), id = cmd.join(' ').replace(' --skip-before-tests', '');
  const where = path.relative(top, j.dir), what = j.module || `${j.runner}${where ? ` (${where})` : ''}`;
  const good = !again && stillGood(st, id);
  if (good) { ran++; console.log(`PASS  ${what}: the same code passed ${Math.round((Date.now() - Date.parse(good.at)) / 60000)} min ago (--again runs it anyway)`); return true; }
  const r = await runLoggedAsync(cmd, log, { cwd: j.dir, shell: IS_WIN });
  const rel = () => [...j.items].map((x) => (path.isAbsolute(x) ? path.relative(top, x) : x));
  if (/No module named pytest|command not found|ENOENT/.test(r.text) && !summary(r.text)) { blocked++; console.log(`CANNOT RUN  ${what}: ${r.text.trim().split('\n').pop()}\n  tests: ${[...j.items].slice(0, 5).join(', ') || what}`); fs.rmSync(log, { force: true }); return true; }
  if (r.code === 0 && /No test files found|No tests found|no tests ran/i.test(r.text)) { none.push(...rel()); fs.rmSync(log, { force: true }); return true; }
  ran++; record({ kind: 'Changed tests', project: path.basename(top), what, ok: r.code === 0, secs: r.secs, state: st, cmd: id });
  if (r.code === 0) { console.log(`PASS  ${what}: ${summary(r.text) || 'ok'} (${r.secs} s)`); fs.rmSync(log, { force: true }); return true; }
  failed++; console.log(`FAIL  ${what} (exit ${r.code}, ${r.secs} s)\n${failures(r.text)}\nFull log: ${log}`); return false;
}
if (!args.includes('--dry-run')) {
  // Frappe tests share one database and go one by one; the others run side by side, at most 3
  const all = [...jobs.values()], side = all.filter((j) => j.runner !== 'frappe');
  await Promise.all([(async () => { for (const j of all.filter((x) => x.runner === 'frappe')) if (!(await one(j)) && args.includes('--failfast')) break; })(), ...Array.from({ length: 3 }, async () => { while (side.length) await one(side.shift()); })]);
}
if (none.length) console.log(`no test found for: ${none.slice(0, 10).join(', ')}${none.length > 10 ? ` and ${none.length - 10} more` : ''}`);
if (full.length) console.log(`needs the full suite: ${full.slice(0, 10).join(', ')}`);
process.exit(failed ? 1 : blocked ? 2 : args.includes('--dry-run') ? (jobs.size ? 0 : 3) : ran ? 0 : 3);
