// A gate for a repo that declares none: the checks its own files already name. It never unlocks a deploy (lib/guard.mjs).
import path from 'node:path';
import { readJSON, readText, exists, git, findUp } from './common.mjs';

export function deriveGate(top, cfg = {}) {
  const parts = [], has = (f) => exists(path.join(top, f));
  const hooks = git(top, 'ls-files', '--', ':(glob)*/hooks.py').out.split('\n')[0];
  if (hooks) {
    const app = hooks.split('/')[0], dev = cfg.devSites || [], bench = findUp(top, 'sites/apps.txt');
    if (!bench || dev.length !== 1) return { why: `a Frappe app needs one dev site: set devSites in ~/.claude/mithtech-kit.local.json, or add .claude/gate` };
    if (path.basename(top) !== app || /-worktrees(\/|$)/.test(top)) return { why: 'a Frappe gate runs in the bench\'s own checkout' };
    return { cmd: `bench --site ${dev[0]} run-tests --app ${app}`, from: 'worked out: Frappe app', derived: true };
  }
  if (has('Cargo.toml')) parts.push('cargo fmt --all -- --check', 'cargo clippy --workspace --all-targets -- -D warnings', 'cargo test --workspace -q');
  if (has('go.mod')) parts.push('go vet ./...', 'go test ./...');
  if (has('pubspec.yaml')) parts.push('flutter analyze', 'flutter test');
  if (has('package.json')) {
    const s = readJSON(path.join(top, 'package.json'), {}).scripts || {};
    const pm = has('pnpm-lock.yaml') ? 'pnpm' : has('yarn.lock') ? 'yarn' : 'npm';
    const watch = (c) => /\b(vitest|jest)\b/.test(c) && !/\b(vitest run|--run|--watch=false)\b/.test(c) && /vitest|--watch/.test(c);
    for (const k of [['lint'], ['typecheck', 'type-check', 'check-types', 'check'], ['test', 'test:unit']]) {
      const n = k.find((x) => s[x] && !/no test specified/.test(s[x]));
      if (n) parts.push(`${watch(s[n]) ? 'CI=1 ' : ''}${pm} run ${pm === 'npm' ? '-s ' : ''}${n}`);
    }
  }
  if (has('pyproject.toml') && /pytest/.test(readText(path.join(top, 'pyproject.toml')))) parts.push(`${has('uv.lock') ? 'uv run ' : ''}python3 -m pytest -q`);
  // quick checks first and side by side: a lint or type error shows before the slow tests start
  const slow = (c) => /\btest\b|pytest/.test(c), quick = parts.filter((c) => !slow(c));
  return parts.length ? { cmd: parts.join(' && '), stages: quick.length > 1 && !has('Cargo.toml') ? [quick, parts.filter(slow)] : null, from: 'worked out from the repo', derived: true } : { why: 'no test or lint command found' };
}
