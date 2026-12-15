// Which files changed, and against what. Shared by test-changed.mjs and check-changed.mjs.
import { git } from './common.mjs';

export const lines = (s) => s.split('\n').filter(Boolean);
const ok = (top, ref) => git(top, 'rev-parse', '--verify', '--quiet', `${ref}^{commit}`).code === 0;

// --base, else feat/<slug> on a unit/<slug>/<unit> branch, else the default branch on the remote, else HEAD
export function findBase(top, given) {
  if (given) { if (!ok(top, given)) throw new Error(`unknown base ${given}`); return given; }
  const cur = git(top, 'rev-parse', '--abbrev-ref', 'HEAD').out, unit = cur.match(/^unit\/([^/]+)\//);
  if (unit && ok(top, `feat/${unit[1]}`)) return `feat/${unit[1]}`;
  const up = git(top, 'symbolic-ref', '--short', 'refs/remotes/origin/HEAD').out;
  for (const r of [up, 'origin/main', cur !== 'main' && 'main']) if (r && ok(top, r)) return r;
  return 'HEAD';
}
// { ref, base, files }: committed since the base, uncommitted and untracked
export function changedFiles(top, given) {
  const ref = findBase(top, given);
  const base = git(top, 'merge-base', 'HEAD', ref).out || ref;
  const d = git(top, '-c', 'core.quotePath=false', 'diff', '--name-only', '--no-renames', base);
  if (d.code !== 0) throw new Error(`cannot compare with ${ref}: ${d.err.split('\n')[0]}`);
  const files = [...new Set([...lines(d.out), ...lines(git(top, '-c', 'core.quotePath=false', 'ls-files', '--others', '--exclude-standard').out)])].sort();
  return { ref, base, files };
}
// file -> Set of added line numbers; an untracked file is missing from the map (every line is new)
export function addedLines(top, base) {
  const map = new Map(); let cur = null;
  for (const l of git(top, '-c', 'core.quotePath=false', 'diff', '-U0', '--no-renames', '--no-color', '--no-ext-diff', '--src-prefix=a/', '--dst-prefix=b/', base).out.split('\n')) {
    if (l.startsWith('+++ ')) { cur = l.startsWith('+++ b/') ? l.slice(6) : null; if (cur) map.set(cur, new Set()); continue; }
    const h = cur && l.match(/^@@ -\S+ \+(\d+)(?:,(\d+))? @@/);
    if (h) for (let i = 0; i < Number(h[2] ?? 1); i++) map.get(cur).add(Number(h[1]) + i);
  }
  return map;
}
