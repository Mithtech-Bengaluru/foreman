// test-changed.mjs (what to run instead, Python runner, site pool) and the test numbers of insights.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { KIT } from '../lib/common.mjs';

export async function testingTests({ t, tmp: root, env: base }) {
  const tmp = fs.realpathSync(fs.mkdtempSync(path.join(root, 'testing-'))), claude = path.join(tmp, 'claude'), SCRIPT = path.join(KIT, 'scripts', 'test-changed.mjs');
  const env = { ...base, CLAUDE_CONFIG_DIR: claude, FOREMAN_SLOT_DIR: path.join(tmp, 'slots') };
  const put = (d, rel, s, mode) => { const p = path.join(d, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); if (mode) fs.chmodSync(p, mode); };
  const gg = (d, ...a) => spawnSync('git', ['-C', d, '-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...a], { encoding: 'utf8' });
  const repo = (name, files) => { const d = path.join(tmp, name); for (const [f, s] of Object.entries(files)) put(d, f, s); gg(d, 'init', '-q', '-b', 'main'); gg(d, 'add', '-A'); gg(d, 'commit', '-qm', 'a'); return d; };
  const tc = (d, a = [], e = env) => { const r = spawnSync(process.execPath, [SCRIPT, ...a], { cwd: d, env: e, encoding: 'utf8' }); return { status: r.status, out: r.stdout + r.stderr }; };
  const cfg = (o) => put(claude, 'foreman.local.json', JSON.stringify(o));
  cfg({ protectedSites: ['real.localhost'] });

  // 1. an exact command when there is nothing to run
  const js = repo('js', { 'package.json': JSON.stringify({ scripts: { test: 'node --test', lint: 'x' } }), 'pnpm-lock.yaml': '1', 'a.js': '1', 'a.css': '1', 'go/go.mod': 'module x', 'go/pkg/b.go': '1' });
  put(js, 'a.js', '2'); const a1 = tc(js); t('testing: no test found prints the command to use instead', a1.status === 3 && /no test found for: a\.js\n {2}instead: pnpm run test/.test(a1.out), a1.out);
  gg(js, 'checkout', '-q', '.'); put(js, 'a.css', '2'); const a2 = tc(js); t('testing: a style change needs no test and names the lint', a2.status === 3 && /style only, no test needed: a\.css\n {2}instead: pnpm run lint/.test(a2.out) && !/no test found/.test(a2.out), a2.out);
  // a repo that tests its styles: the tests that name the file run, and it never says that no test is needed
  const cs = repo('styles', { 'a.css': '1', 'b.css': '1', 'c.css': '1', 'package.json': '{"scripts":{"test":"node --test"}}', 'a.test.mjs': "import test from 'node:test'; test('reads a.css', () => {});\n", 'x.test.mjs': "import test from 'node:test'; test('no style', () => { throw new Error('must not run'); });\n", ...Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`m${i}.test.mjs`, "import 'node:test'; // c.css\n"])) });
  put(cs, 'a.css', '2'); const s1 = tc(cs); t('testing: a style change runs the tests that name the file', s1.status === 0 && /PASS {2}node --test/.test(s1.out) && !/no test needed/.test(s1.out), s1.out);
  gg(cs, 'checkout', '-q', '.'); put(cs, 'b.css', '2'); const s2 = tc(cs); t('testing: with style tests in the repo, an unnamed style file gets a command, not "no test needed"', s2.status === 3 && /no test found for: b\.css\n {2}instead: npm run test/.test(s2.out) && !/no test needed/.test(s2.out), s2.out);
  gg(cs, 'checkout', '-q', '.'); put(cs, 'c.css', '2'); const s3 = tc(cs); t('testing: a style file that many tests name needs the suite', s3.status === 3 && /needs the full suite: c\.css/.test(s3.out), s3.out);
  gg(js, 'checkout', '-q', '.'); put(js, 'package.json', JSON.stringify({ scripts: { test: 'node --test' } })); const a3 = tc(js); t('testing: a full suite prints its command and says once', a3.status === 3 && /needs the full suite: package\.json\n {2}instead: pnpm run test\n {2}run it once/.test(a3.out), a3.out);
  gg(js, 'checkout', '-q', '.'); put(js, 'go/pkg/b.go', '2'); const a4 = tc(js); t('testing: a Go file names its own package', /instead: \(cd go && go test \.\/pkg\)/.test(a4.out), a4.out);
  const rs = repo('rs', { 'Cargo.toml': '[workspace]', 'c/Cargo.toml': '[package]\nname = "cc"', 'Cargo.lock': '1' });
  put(rs, 'c/Cargo.toml', '[package]\nname = "cc"\n'); put(rs, 'Cargo.lock', '2'); const a5 = tc(rs); t('testing: Cargo files name the package or the workspace', /cargo test -q -p cc/.test(a5.out) && /cargo test -q --workspace/.test(a5.out), a5.out);

  if (process.platform !== 'win32') {
    // 2. Python: the repo's own environment, else unittest; tests written for pytest are never a pass there
    const bin = path.join(tmp, 'bin'), nopytest = (extra) => `#!/bin/sh\ncase "$*" in *"import pytest"*) exit 1;; *"import unittest"*) exit 0;; esac\n${extra}\n`;
    const penv = { ...env, PATH: `${bin}${path.delimiter}${env.PATH}` };
    const py = repo('py', { 'pkg/__init__.py': '', 'pkg/calc.py': '1', 'pkg/lone.py': '1', 'tests/test_sums.py': 'from pkg.calc import add\n', 'tests/test_other.py': 'import os\n' });
    put(bin, 'python3', nopytest('echo "args $*" >&2; echo "Ran 2 tests in 0.1s"; echo OK'), 0o755);
    put(py, 'pkg/calc.py', '2'); const p1 = tc(py, [], penv); t('testing: without pytest it uses unittest, on the test that imports the module', p1.status === 0 && /PASS {2}unittest: Ran 2 tests/.test(p1.out), p1.out);
    const pd = tc(py, ['--dry-run'], penv); t('testing: a module is matched by import, not every test runs', /unittest tests\/test_sums\.py/.test(pd.out) && !/test_other/.test(pd.out), pd.out);
    put(bin, 'python3', nopytest('echo "NO TESTS RAN"; echo "Ran 0 tests in 0.0s"; exit 5'), 0o755);
    const p2 = tc(py, ['--again'], penv); t('testing: unittest that finds 0 tests cannot run, and names pytest', p2.status === 2 && /CANNOT RUN {2}unittest/.test(p2.out) && /instead: uv run --with pytest python3 -m pytest -q tests\/test_sums\.py/.test(p2.out) && !/PASS/.test(p2.out), p2.out);
    put(py, '.venv/bin/python', '#!/bin/sh\ncase "$*" in *"import pytest"*) exit 0;; esac\necho "1 passed in 0.1s"\n', 0o755); put(py, '.gitignore', '.venv\n');
    const p3 = tc(py, [], penv); t('testing: a virtual environment with pytest wins', p3.status === 0 && /PASS {2}pytest: 1 passed/.test(p3.out), p3.out);
    gg(py, 'checkout', '-q', '.'); put(py, 'pkg/lone.py', '2'); const p4 = tc(py, [], penv); t('testing: a Python file no test imports names the suite and asks for a test', p4.status === 3 && /no test found for: pkg\/lone\.py\n {2}instead: \.venv\/bin\/python -m pytest -q\n {2}a change in behaviour needs a new test/.test(p4.out), p4.out);

    // 3. Frappe: a worktree is refused with the exact command; a pool site is taken, one run at a time
    const bn = path.join(tmp, 'bench'), app = path.join(bn, 'apps', 'framith_x'), DT = 'framith_x/mod/doctype/thing';
    put(bn, 'sites/apps.txt', 'framith_x\n'); for (const [f, s] of Object.entries({ 'framith_x/hooks.py': '', [`${DT}/thing.py`]: '1', [`${DT}/thing.json`]: '{}', [`${DT}/test_thing.py`]: '1' })) put(app, f, s);
    gg(app, 'init', '-q', '-b', 'main'); gg(app, 'add', '-A'); gg(app, 'commit', '-qm', 'a');
    put(bin, 'bench', '#!/bin/sh\necho "site $2"\necho "Ran 1 test in 0.1s"\necho OK\n', 0o755);
    const wt = path.join(tmp, 'wt'); gg(app, 'worktree', 'add', '-q', wt, '-b', 'w'); put(wt, `${DT}/thing.py`, '3');
    const f1 = tc(wt, ['--site', 'a.localhost'], penv); t('testing: a Frappe worktree is refused, with the command that runs its own code', f1.status === 2 && f1.out.includes(`(cd ${bn} && PYTHONPATH=${wt} node ${path.join(KIT, 'scripts', 'slot.mjs')} run --site a.localhost --label wt -- bench --site a.localhost run-tests --app framith_x --module framith_x.mod.doctype.thing.test_thing)`), f1.out);
    const I2 = await import(pathToFileURL(path.join(KIT, 'lib', 'instead.mjs')).href), two = I2.worktreeCommands(wt, 'framith_x', ['a.ok', 'a.bad', 'a.ok'], 's.localhost').cmds;
    put(bin, 'bench', '#!/bin/sh\necho "$*"\ncase "$*" in *bad*) exit 1;; esac\n', 0o755); const lp = spawnSync('sh', ['-c', two[0]], { env: penv, encoding: 'utf8' }); put(bin, 'bench', '#!/bin/sh\necho "site $2"\necho "Ran 1 test in 0.1s"\necho OK\n', 0o755);
    t('testing: several worktree modules are one command that runs all and fails when one fails', two.length === 1 && lp.status === 1 && (lp.stdout.match(/--module a\./g) || []).length === 3, two.join() + lp.stdout + lp.stderr);
    const f1p = tc(wt, ['--site', 'real.localhost'], penv); t('testing: a protected site is never put in a printed command', f1p.status === 2 && !/--site real\.localhost/.test(f1p.out), f1p.out);
    put(app, `${DT}/thing.json`, '{"a":1}'); cfg({ protectedSites: ['real.localhost'], testSites: ['real.localhost', { site: 'other.localhost', apps: ['another'] }, 'p1.localhost', { site: 'p2.localhost', apps: ['framith_x'] }] });
    const f2 = tc(app, ['--dry-run'], penv); t('testing: a DocType JSON runs its test, on a pool site that has the app', f2.status === 0 && /--site p1\.localhost/.test(f2.out), f2.out);
    const S = await import(pathToFileURL(path.join(KIT, 'lib', 'sitepool.mjs')).href), c = JSON.parse(fs.readFileSync(path.join(claude, 'foreman.local.json'), 'utf8'));
    t('testing: the pool leaves out protected sites and sites without the app', S.poolSites('framith_x', c).join() === 'p1.localhost,p2.localhost', S.poolSites('framith_x', c).join());
    put(tmp, 'slots/site-p1.localhost/slot-0.lock', `${process.pid}\tbusy\tnow\n`); const f3 = tc(app, [], penv);
    t('testing: a busy pool site is passed over, and the site is free again after the run', f3.status === 0 && /PASS/.test(f3.out) && !fs.readdirSync(path.join(tmp, 'slots', 'site-p2.localhost')).length && fs.existsSync(path.join(tmp, 'slots/site-p1.localhost/slot-0.lock')), f3.out);
    const same = tc(app, ['--site', 'p3.localhost'], penv); t('testing: a pass on the same code counts on every site of the bench (owner)', same.status === 0 && /the same code passed/.test(same.out), same.out);
    const full1 = tc(app, ['--site', 'p1.localhost', '--again', '--wait', '0'], penv); t('testing: a site that stays busy ends the wait and names the holder', full1.status === 2 && /no test site came free/.test(full1.out) && new RegExp(`p1\\.localhost: busy, process ${process.pid}`).test(full1.out) && !/PASS/.test(full1.out), full1.out);
    const slot = (site) => spawnSync(process.execPath, [path.join(KIT, 'scripts', 'slot.mjs'), 'run', '--site', site, '--wait', '0', '--', 'sh', '-c', 'echo ran; exit 3'], { env: penv, encoding: 'utf8' });
    const sb = slot('p1.localhost'), sf = slot('p4.localhost'); t('slot --site: refuses a busy site, runs on a free one, keeps the exit code and frees it', sb.status === 2 && !/ran/.test(sb.stdout) && sf.status === 3 && /ran/.test(sf.stdout) && !fs.readdirSync(path.join(tmp, 'slots', 'site-p4.localhost')).length, sb.stderr + sf.stdout + sf.stderr);
    const last = JSON.parse(fs.readFileSync(path.join(claude, 'foreman', 'runs.jsonl'), 'utf8').trim().split('\n').pop()); t('testing: the free site was the second one', !/--site/.test(last.cmd) && last.what.endsWith('test_thing'), JSON.stringify(last));
  }

  // 4. the numbers: only commands that run count; full and narrow, and minutes inside the tests
  const I = await import(pathToFileURL(path.join(KIT, 'lib', 'insights.mjs')).href), k = (c) => I.kindOf(c) || '-';
  const mention = ['grep -rn pytest .', 'git commit -m "run vitest"', 'cat kit/scripts/test-changed.mjs', "python3 - <<'EOF'\nprint('bench run-tests')\nEOF", 'node x/gate.mjs --status', 'which pytest'];
  t('insights: a command that only names a test tool is not a run', mention.every((c) => k(c) === '-'), mention.map(k).join());
  t('insights: runs behind cd, a lock or variables still count', k('cd a && lockf /tmp/x bench --site s run-tests --app y') === 'Frappe tests' && k('PYTHONPATH=/w bench --site s run-tests --app y | tail') === 'Frappe tests' && k('cd p; npx vitest run a.test.ts') === 'JavaScript tests' && k('node /k/gate.mjs') === 'Kit gate');
  t('insights: full and narrow runs', I.isFull('Frappe tests', 'bench run-tests --app x') && !I.isFull('Frappe tests', 'bench run-tests --app x --module y') && I.isFull('JavaScript tests', 'pnpm --filter x run test') && !I.isFull('JavaScript tests', 'npx vitest run src/a.test.ts') && I.isFull('Python tests', 'python3 -m pytest -q') && !I.isFull('Python tests', 'pytest tests/test_a.py'));
  t('insights: minutes inside the tests come from the output', I.insideMin('Ran 3 tests in 30.0s\nx\nRan 1 test in 30.0s') === 1 && I.insideMin('   Duration  500ms (x)') === 0.5 / 60 && I.insideMin('ok') === null);

  // 5. bugs found after the gate
  const esc = (...a) => spawnSync(process.execPath, [path.join(KIT, 'scripts', 'gate.mjs'), '--escaped', ...a], { cwd: js, env, encoding: 'utf8' });
  const bad = esc('nonsense', 'x'), good = esc('browser', 'Save did nothing'); const rep = spawnSync(process.execPath, [path.join(KIT, 'foreman.mjs'), 'tests', '7'], { env, encoding: 'utf8' });
  t('gate --escaped records a bug by kind and the report counts it', bad.status === 1 && good.status === 0 && /after a passed gate: 1 \(browser 1\)/.test(rep.stdout), bad.stderr + good.stdout + rep.stdout + rep.stderr);
}
