// What to run when test-changed.mjs has nothing to run: one exact command per changed file. It runs no test itself.
import path from 'node:path';
import { KIT, IS_WIN, run, exists, readJSON, readText, findUp, git } from './common.mjs';

const q = (s) => (/^[\w@%+=:,./-]+$/.test(s) ? s : `'${s.replace(/'/g, `'\\''`)}'`);
export const shell = (cmd) => cmd.map(String).map(q).join(' ');
const near = (top, f, name) => { let d = path.dirname(path.join(top, f)); for (;;) { if (exists(path.join(d, name))) return d; if (d === top || path.dirname(d) === d) return null; d = path.dirname(d); } };
const inDir = (top, dir, cmd) => (dir === top ? cmd : `(cd ${q(path.relative(top, dir))} && ${cmd})`);

// The repo's own Python: uv, then a virtual environment, then python3. Without pytest it is unittest.
const seen = new Map();
export function pyRunner(top) {
  if (seen.has(top)) return seen.get(top);
  const all = [];
  if (exists(path.join(top, 'uv.lock'))) all.push(['uv', 'run', 'python3']);
  for (const v of ['.venv', 'venv', 'env']) { const p = path.join(top, v, IS_WIN ? 'Scripts/python.exe' : 'bin/python'); if (exists(p)) all.push([p]); }
  all.push([IS_WIN ? 'python' : 'python3']);
  const has = (c, m) => run(c[0], [...c.slice(1), '-c', `import ${m}`], { cwd: top }).code === 0;
  const p = all.find((c) => has(c, 'pytest')), u = p || all.find((c) => has(c, 'unittest')) || all.at(-1);
  const r = p ? { name: 'pytest', cmd: [...p, '-m', 'pytest', '-q'] } : { name: 'unittest', cmd: [...u, '-m', 'unittest'] };
  seen.set(top, r); return r;
}
export const withPytest = (files) => `uv run --with pytest python3 -m pytest -q ${shell(files)}`;

const frappeSuite = (o) => `(cd ${q(o.bench || '<bench>')} && ${o.tree ? `PYTHONPATH=${q(o.tree)} ` : ''}bench --site ${o.site || '<dev site>'} run-tests --app ${o.app})`;
function jsScript(top, f, names) {
  let d = path.dirname(path.join(top, f));
  for (;;) {
    const s = readJSON(path.join(d, 'package.json'), {}).scripts || {}, n = names.find((x) => s[x] && !/no test specified/.test(s[x]));
    if (n) { const pm = exists(path.join(top, 'pnpm-lock.yaml')) ? 'pnpm' : exists(path.join(top, 'yarn.lock')) ? 'yarn' : 'npm'; return inDir(top, d, `${pm} run ${n}`); }
    if (d === top || path.dirname(d) === d) return null; d = path.dirname(d);
  }
}
const types = (top, f) => { const d = near(top, f, 'tsconfig.json'); return d && `node ${q(path.join(KIT, 'scripts', 'typecheck.mjs'))} ${q(path.relative(top, d) || '.')}`; };
const gate = () => `node ${q(path.join(KIT, 'scripts', 'gate.mjs'))}`;

// the whole suite a file belongs to; o = { app, bench, site, tree } for a Frappe app
export function suiteFor(top, f, o = {}) {
  const name = path.basename(f);
  if (/^Cargo\.(toml|lock)$|\.rs$/.test(name)) { const d = near(top, f, 'Cargo.toml'), pkg = d && d !== top && (readText(path.join(d, 'Cargo.toml')).match(/\[package\][^[]*?\bname\s*=\s*"([^"]+)"/) || [])[1]; return pkg && name !== 'Cargo.lock' ? `cargo test -q -p ${pkg}` : 'cargo test -q --workspace'; }
  if (o.app && /\.(py|toml|txt|html|json)$/.test(name) && !/^(package|tsconfig).*\.json$|-lock\.json$/.test(name)) return (name === 'patches.txt' ? `(cd ${q(o.bench || '<bench>')} && bench --site ${o.site || '<dev site>'} migrate) && ` : '') + frappeSuite(o);
  if (/\.(py|toml)$|^uv\.lock$/.test(name)) return shell(pyRunner(top).cmd.map((x) => (path.isAbsolute(x) ? path.relative(top, x) : x)));
  if (/\.go$/.test(name)) { const d = near(top, f, 'go.mod') || top; return inDir(top, d, 'go test ./...'); }
  if (/\.dart$/.test(name)) { const d = near(top, f, 'pubspec.yaml') || top; return inDir(top, d, 'flutter test'); }
  return jsScript(top, f, ['test', 'test:unit']) || gate();
}
// no test belongs to the file: the narrowest command that still says something about it
export function checkFor(top, f, o = {}) {
  if (/\.go$/.test(f)) { const d = near(top, f, 'go.mod') || top; return inDir(top, d, `go test ./${path.relative(d, path.dirname(path.join(top, f))).split(path.sep).join('/') || '.'}`); }
  if (/\.([cm]?[jt]sx?|vue|svelte)$/.test(f)) return (/\.tsx?$/.test(f) && types(top, f)) || jsScript(top, f, ['typecheck', 'type-check', 'check', 'test']) || gate();
  return suiteFor(top, f, o);
}
export const lintFor = (top, f) => jsScript(top, f, ['lint']);

// A Frappe worktree: the bench loads its own copy of the app unless this one is first on the Python path.
export function worktreeCommands(top, app, modules, site) {
  const main = (git(top, 'worktree', 'list', '--porcelain').out.match(/^worktree (.+)$/m) || [])[1];
  const apps = findUp(top, 'sites/apps.txt') || (main && findUp(main, 'sites/apps.txt')), bench = apps && path.dirname(path.dirname(apps));
  if (!bench || !exists(path.join(bench, 'apps', app))) return null;
  // the same lock test-changed.mjs takes, so two sessions never test on one site at the same time
  const on = site || '<dev site>', one = (m) => `PYTHONPATH=${q(top)} node ${q(path.join(KIT, 'scripts', 'slot.mjs'))} run --site ${on} --label ${q(path.basename(top))} -- bench --site ${on} run-tests --app ${app} --module ${m}`;
  // several modules: one line that runs them all and still fails when one fails
  return { bench, cmds: modules.length < 2 ? modules.map((m) => `(cd ${q(bench)} && ${one(m)})`) : [`(cd ${q(bench)}; f=0; for m in ${modules.join(' ')}; do ${one('$m')} || f=1; done; exit $f)`] };
}
