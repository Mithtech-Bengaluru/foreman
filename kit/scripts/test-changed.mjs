#!/usr/bin/env node
// Run only the tests that belong to the changed files. Picks the runner per package: Vitest, Jest, Cargo, pytest or Frappe.
//   node kit/scripts/test-changed.mjs [--base <ref>] [--site <dev site>] [--wait <minutes>] [--failfast] [--again] [--dry-run]
// Runners work side by side. A run that passed on exactly the same code in the last 2 hours is not repeated (--again).
// Changed files: everything since the base, committed or not. Base: --base, else feat/<slug> on a unit/<slug>/<unit>
// branch, else the default branch on the remote, else HEAD.
// Frappe site: --site, else the first free site of the pool (`testSites` in the local config). One run per site at a time;
// it waits at most --wait minutes (10) and then names who holds the site. A pass on the same code counts on every site of the bench.
// Nothing to run, a full suite needed, or a run that cannot start: it prints the exact command to use instead.
// Exit 0 pass, 1 a test failed, 2 cannot run, 3 no test belongs to the changed files.
// This is not the gate: the full suite still runs before a push.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { run, git, exists, readText, readJSON, IS_WIN } from '../lib/common.mjs';
import { devBench, isDevSite } from '../lib/site.mjs';
import { poolSites, takeSite, WAIT_MIN } from '../lib/sitepool.mjs';
import { release } from '../lib/slots.mjs';
import { pyRunner, withPytest, suiteFor, checkFor, lintFor, worktreeCommands } from '../lib/instead.mjs';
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
const jobs = new Map(), none = [], full = [], style = [];
const add = (key, make, item) => { if (!jobs.has(key)) jobs.set(key, { ...make(), items: new Set() }); if (item) jobs.get(key).items.add(item); };
const tracked = lines(git(top, '-c', 'core.quotePath=false', 'ls-files', '--cached', '--others', '--exclude-standard').out);

// Frappe: the app package holds hooks.py. A module is tested by test files beside it or named after it.
const hooks = tracked.find((f) => /^[^/]+\/hooks\.py$/.test(f)), app = hooks && hooks.split('/')[0];
const pyTests = (f) => {
  const b = path.basename(f, '.py'), dir = path.dirname(f);
  if (/^test_.*\.py$|_test\.py$/.test(path.basename(f))) return exists(path.join(top, f)) ? [f] : [];
  const tests = tracked.filter((t) => /(^|\/)(test_[^/]*|[^/]*_test)\.py$/.test(t) && exists(path.join(top, t)));
  const own = tests.filter((t) => path.dirname(t) === dir && /\/doctype\//.test(f) || path.basename(t) === `test_${b}.py`);
  if (own.length || !/\.py$/.test(f)) return own;
  // no test is named after the module: take the tests that import it
  const mod = f.replace(/^src\//, '').replace(/(\/__init__)?\.py$/, '').split('/'), last = mod.at(-1), esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const uses = new RegExp(`(?<![\\w.])${esc(mod.join('.'))}(?!\\w)${mod.length > 1 ? `|from\\s+${esc(mod.slice(0, -1).join('.'))}\\s+import\\s+(\\([^)]*|[^\\n]*)\\b${esc(last)}\\b` : ''}`);
  return tests.filter((t) => uses.test(readText(path.join(top, t))));
};
// style tests: test files that read or name a style sheet. A change runs the ones that name its file.
let styled; const styleTests = () => (styled ??= tracked.filter((t) => /(\.(test|spec)\.[cm]?[jt]sx?|(^|\/)(test_[^/]*|[^/]*_test)\.py)$/.test(t) && exists(path.join(top, t))).map((t) => ({ t, s: readText(path.join(top, t)) })).filter((x) => /\.(css|scss|less)\b/.test(x.s)));
const jsRunner = (f) => {
  const dir = up(f, 'package.json'), p = dir && readJSON(path.join(dir, 'package.json'), {}), deps = { ...p?.dependencies, ...p?.devDependencies };
  const runner = dir && (bin(dir, 'vitest') && (deps.vitest || /vitest/.test(p.scripts?.test || '')) ? 'vitest' : bin(dir, 'jest') && (deps.jest || /jest/.test(p.scripts?.test || '')) ? 'jest' : null);
  return { runner, dir };
};
const addJs = ({ runner, dir }, f) => add(`${runner}:${dir}`, () => ({ runner, dir, cmd: (i) => [bin(dir, runner), ...(runner === 'vitest' ? ['related', '--run', '--passWithNoTests'] : ['--passWithNoTests', '--findRelatedTests']), ...i] }), path.join(top, f));
const addPy = (t) => (app ? add(`frappe:${t}`, () => ({ runner: 'frappe', module: t.replace(/\.py$/, '').split('/').join('.') })) : add('python', () => ({ runner: pyRunner(top).name, dir: top, cmd: (i) => [...pyRunner(top).cmd, ...i] }), t));
const addStyle = ({ t, s }) => {
  if (/\.py$/.test(t)) return addPy(t);
  if (/['"]node:test['"]/.test(s)) return add('node', () => ({ runner: 'node --test', dir: top, cmd: (i) => ['node', '--test', ...i] }), t);
  const j = jsRunner(t); if (j.runner) return addJs(j, t);
  none.push(t);
};
const MANY = 8; // more test files than this import it: a shared module, so the suite runs once instead

for (const f of changed) {
  const name = path.basename(f), gone = !exists(path.join(top, f));
  if (/^(package\.json|Cargo\.toml|pyproject\.toml|conftest\.py|hooks\.py|patches\.txt)$|lock(\.ya?ml|\.json)?$|\.config\.[cm]?[jt]s$/.test(name)) { full.push(f); continue; }
  if (/\.([cm]?[jt]sx?|vue|svelte)$/.test(name)) {
    const j = jsRunner(f);
    if (!j.runner || gone) { none.push(f); continue; }
    addJs(j, f);
  } else if (/\.rs$/.test(name)) {
    const dir = up(f, 'Cargo.toml'), pkg = dir && (readText(path.join(dir, 'Cargo.toml')).match(/\[package\][^[]*?\bname\s*=\s*"([^"]+)"/) || [])[1];
    if (!pkg) { none.push(f); continue; }
    add('cargo', () => ({ runner: 'cargo', dir: top, cmd: (i) => ['cargo', ...(nextest() ? ['nextest', 'run', '--no-tests=pass'] : ['test', '-q']), ...i.flatMap((x) => ['-p', x])] }), pkg);
  } else if (/\.py$/.test(name)) {
    const ts = pyTests(f);
    if (!ts.length) { none.push(f); continue; }
    if (ts.length > MANY) { full.push(f); continue; }
    ts.forEach(addPy);
  } else if (app && /\/doctype\/([^/]+)\/\1\.json$/.test(f) && pyTests(f).length) {
    pyTests(f).forEach(addPy);
  } else if (/\.(css|scss|less)$/.test(name)) {
    const names = new RegExp(`(?<![\\w.-])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\w)`), named = styleTests().filter((x) => names.test(x.s));
    if (!styleTests().length) style.push(f); else if (named.length > MANY) full.push(f); else if (named.length) named.forEach(addStyle); else none.push(f);
  } else if (/\.(json|html|go|dart)$/.test(name)) none.push(f);
}

// Frappe tests run on the bench's own checkout and a dev site; anything else would test other code or real data
const dry = args.includes('--dry-run'), instead = {};
let blocked = 0, lock = null, waited = 0;
if (app) {
  const mods = [...jobs.values()].filter((j) => j.runner === 'frappe').map((j) => j.module), given = val('--site');
  instead.app = app; if (given && isDevSite(given)) instead.site = given;
  const wt = worktreeCommands(top, app, mods, instead.site || (given ? null : poolSites(app)[0])); if (wt) { instead.bench = wt.bench; if (fs.realpathSync(path.join(wt.bench, 'apps', app)) !== fs.realpathSync(top)) instead.tree = top; }
  if (mods.length) {
    try {
      const pool = given ? [given] : poolSites(app);
      const { bench, site } = devBench(top, app, pool[0]); instead.site = site;
      let use = site;
      if (!dry) {
        const t = await takeSite(pool.length ? pool : [site], { label: `test-changed ${app}`, waitMs: (Number(val('--wait') ?? WAIT_MIN) || 0) * 6e4, onWait: (l) => console.log(`test-changed: waiting for a free test site (${l.join(', ')})`) });
        ({ site: use, lock, waited } = t); process.on('exit', () => release(lock)); instead.site = use;
        if (waited) console.log(`test-changed: waited ${waited} s for ${use}`);
      }
      let first = true;
      for (const j of jobs.values()) if (j.runner === 'frappe') { j.dir = bench; const skip = first ? [] : ['--skip-before-tests']; first = false; j.cmd = () => ['bench', '--site', use, 'run-tests', '--app', app, '--module', j.module, ...skip]; } // the app's test setup runs once, not per module
    } catch (e) {
      for (const [k, j] of jobs) if (j.runner === 'frappe') jobs.delete(k);
      blocked++; console.error(`test-changed: ${e.message}`);
      if (instead.tree) console.error(`  this is a worktree. Run its code on a dev site that holds its DocTypes${instead.site || poolSites(app).length ? '' : ' (name one)'}:\n${wt.cmds.map((c) => `  ${c}`).join('\n')}`);
    }
  }
}

const runners = [...new Set([...jobs.values()].map((j) => j.runner))];
console.log(`test-changed: ${changed.length} file(s) changed since ${ref}; runner: ${runners.join(', ') || 'none'}`);
if (dry) { for (const j of jobs.values()) console.log(`- (${path.relative(top, j.dir) || '.'}) ${j.cmd([...j.items]).map((x) => (path.isAbsolute(x) ? path.relative(j.dir, x) : x)).join(' ')}`); }
let failed = 0, n = 0, ran = 0;
const st = dry ? '' : state(top), again = args.includes('--again');
async function one(j) {
  const log = path.join(os.tmpdir(), `kit-test-changed-${process.pid}-${n++}.log`), cmd = j.cmd([...j.items]), id = cmd.join(' ').replace(' --skip-before-tests', '').replace(/ --site \S+/, '');
  const where = path.relative(top, j.dir), what = j.module || `${j.runner}${where ? ` (${where})` : ''}`;
  const good = !again && stillGood(st, id);
  if (good) { ran++; console.log(`PASS  ${what}: the same code passed ${Math.round((Date.now() - Date.parse(good.at)) / 60000)} min ago (--again runs it anyway)`); return true; }
  const r = await runLoggedAsync(cmd, log, { cwd: j.dir, shell: IS_WIN });
  const rel = () => [...j.items].map((x) => (path.isAbsolute(x) ? path.relative(top, x) : x));
  // unittest cannot run tests written for pytest: it fails to import them, or finds none and says so
  const wrongPy = j.runner === 'unittest' && /No module named '?pytest|\bRan 0 tests\b|NO TESTS RAN/.test(r.text);
  if (wrongPy || (/No module named '?pytest|command not found|ENOENT/.test(r.text) && !summary(r.text))) {
    blocked++; fs.rmSync(log, { force: true });
    const why = wrongPy ? 'these tests need pytest, and no Python of this repo has it' : r.text.trim().split('\n').pop();
    console.log(`CANNOT RUN  ${what}: ${why}\n  tests: ${[...j.items].slice(0, 5).join(', ') || what}\n  instead: ${/pytest|unittest/.test(j.runner) ? withPytest([...j.items]) : `(cd ${where || '.'} && ${cmd.map((x) => (path.isAbsolute(x) ? path.relative(j.dir, x) : x)).join(' ')}) once ${cmd[0]} is on the PATH`}`);
    return true;
  }
  if ((r.code === 0 || (r.code === 5 && j.runner === 'pytest')) && /No test files found|No tests found|no tests ran/i.test(r.text)) { none.push(...rel()); fs.rmSync(log, { force: true }); return true; }
  ran++; record({ kind: 'Changed tests', project: path.basename(top), what, ok: r.code === 0, secs: r.secs, state: st, cmd: id, ...(j.runner === 'frappe' && waited ? { waited } : {}) }); if (j.runner === 'frappe') waited = 0;
  if (r.code === 0) { console.log(`PASS  ${what}: ${summary(r.text) || 'ok'} (${r.secs} s)${r.secs > 60 ? '. Over a minute: run it again only when the change is complete' : ''}`); fs.rmSync(log, { force: true }); return true; }
  failed++; console.log(`FAIL  ${what} (exit ${r.code}, ${r.secs} s)\n${failures(r.text)}\nFull log: ${log}`); return false;
}
if (!dry) {
  // Frappe tests share one database and go one by one; the others run side by side, at most 3
  const all = [...jobs.values()], side = all.filter((j) => j.runner !== 'frappe');
  await Promise.all([(async () => { for (const j of all.filter((x) => x.runner === 'frappe')) if (!(await one(j)) && args.includes('--failfast')) break; })(), ...Array.from({ length: 3 }, async () => { while (side.length) await one(side.shift()); })]);
}
// one line per command, with the files it stands for
const say = (title, files, cmdFor) => {
  if (!files.length) return;
  console.log(`${title}: ${files.slice(0, 10).join(', ')}${files.length > 10 ? ` and ${files.length - 10} more` : ''}`);
  const cmds = [...new Set(files.map((f) => cmdFor(f)).filter(Boolean))];
  for (const c of cmds.slice(0, 5)) console.log(`  instead: ${c}`);
};
say('no test found for', none, (f) => checkFor(top, f, instead));
if (none.length) console.log('  a change in behaviour needs a new test (E06)');
say('needs the full suite', full, (f) => suiteFor(top, f, instead));
if (full.length) console.log('  run it once, when the change is complete');
say('style only, no test needed', style, (f) => lintFor(top, f));
process.exit(failed ? 1 : blocked ? 2 : dry ? (jobs.size ? 0 : 3) : ran ? 0 : 3);
