// What is going on and what waits in every project, kit or not: for Foreman's Work screen. Reads only; git runs side by side.
// Projects are the repos under the coding folder plus the folders of recent Claude sessions outside it.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { CLAUDE_DIR, HOME, exists, readText, localConfig } from './common.mjs';
import { liveRoots, projectDirs, projectName } from './folders.mjs';
import { stackSkill } from './reads.mjs';
import { pending } from './programs.mjs';

const gitA = (cwd, ...a) => new Promise((ok) => execFile('git', ['-C', cwd, ...a], { encoding: 'utf8', timeout: 20000, windowsHide: true, maxBuffer: 16 << 20, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0' } }, (e, out) => ok(e ? '' : out.trim())));
const lines = (s) => s.split('\n').filter(Boolean);
async function pool(list, n, f) { const out = []; let i = 0; await Promise.all(Array.from({ length: Math.min(n, list.length) }, async () => { while (i < list.length) { const k = i++; out[k] = await f(list[k]); } })); return out; }

// Read the start and the end of a file only: transcripts can be hundreds of MB.
function ends(file, size) {
  let fd; try { fd = fs.openSync(file, 'r'); const n = fs.fstatSync(fd).size, take = (at, len) => { const b = Buffer.alloc(len); fs.readSync(fd, b, 0, len, at); return b.toString('utf8'); };
    return n <= 2 * size ? [take(0, n), ''] : [take(0, size), take(n - size, size)]; } catch { return ['', '']; } finally { if (fd !== undefined) fs.closeSync(fd); }
}
const jsonLines = (t, type) => t.split('\n').filter((l) => l.includes(`"type":"${type}"`)).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);

/** Recent Claude sessions, newest first: { cwd, title, prompt, at }. */
export function sessions({ days = 14, max = 300, dir = path.join(CLAUDE_DIR, 'projects') } = {}) {
  const since = Date.now() - days * 864e5, files = [];
  let ds = []; try { ds = fs.readdirSync(dir); } catch { return []; }
  for (const d of ds) { let fsn = []; try { fsn = fs.readdirSync(path.join(dir, d)); } catch { continue; } for (const f of fsn) if (f.endsWith('.jsonl')) { const p = path.join(dir, d, f); try { const t = fs.statSync(p).mtimeMs; if (t >= since) files.push([p, t]); } catch { /* gone */ } } }
  return files.sort((a, b) => b[1] - a[1]).slice(0, max).map(([p, t]) => {
    const [a, z] = ends(p, 256 << 10), both = a + '\n' + z;
    const cwd = (a.match(/"cwd":"((?:[^"\\]|\\.)*)"/) || [])[1];
    const title = jsonLines(both, 'custom-title').pop()?.customTitle || '';
    const prompt = jsonLines(z || a, 'last-prompt').pop()?.lastPrompt || '';
    return { cwd: cwd ? JSON.parse(`"${cwd}"`) : '', title, prompt: prompt.replace(/\s+/g, ' ').slice(0, 140), at: new Date(t).toISOString() };
  }).filter((s) => s.cwd);
}

// STATUS.md: the bullet lines under a heading
export function section(text, name) {
  const at = text.split(/\r?\n/), i = at.findIndex((l) => new RegExp(`^##\\s+${name}\\b`, 'i').test(l)); if (i < 0) return [];
  const out = []; for (const l of at.slice(i + 1)) { if (/^#/.test(l)) break; const m = l.match(/^\s*[-*]\s+(.*)/); if (m) out.push(m[1].replace(/\*\*/g, '').trim()); }
  return out;
}
const OWNER = /^(owner|you|needs me)\b|\bwaits? for (the owner|you|me)\b/i;

/** One project's state. */
export async function project(dir, { sess = [], progs = [], roots = [] } = {}) {
  const g = (...a) => gitA(dir, ...a);
  const [branch, status, up, remotes, stash, wt, log] = await Promise.all([g('symbolic-ref', '--quiet', '--short', 'HEAD'), g('status', '--porcelain'), g('rev-list', '--count', '@{u}..HEAD'), g('remote'), g('stash', 'list'), g('worktree', 'list', '--porcelain'), g('log', '-1', '--format=%cI%x09%s')]);
  const main = (await g('symbolic-ref', '--short', 'refs/remotes/origin/HEAD')).replace(/^origin\//, '') || (await g('rev-parse', '--verify', '--quiet', 'main') ? 'main' : 'master');
  const [merged, unmerged] = await Promise.all([g('branch', '--format=%(refname:short)', '--merged', main), g('branch', '--format=%(refname:short)', '--no-merged', main)]);
  const skip = (b) => b === main || b === branch || b.startsWith('(');
  const trees = wt.split('\n\n').slice(1).map((b) => ({ path: (b.match(/^worktree (.+)$/m) || [])[1], branch: (b.match(/^branch refs\/heads\/(.+)$/m) || [])[1] || '' })).filter((w) => w.path);
  const mergedL = lines(merged).filter((b) => !skip(b)), done = new Set(mergedL);
  const st = readText(path.join(dir, 'STATUS.md')), next = section(st, 'Next');
  // a project under a coding folder has the name the Instructions screen uses for it
  const inRoot = roots.some((r) => dir === r || dir.startsWith(r + path.sep));
  const name = inRoot ? projectName(dir) : path.basename(dir);
  const place = inRoot ? name : dir.startsWith(HOME + path.sep) ? `~${dir.slice(HOME.length)}`.split(path.sep).join('/') : dir;
  const finished = trees.filter((w) => done.has(w.branch)).length, cl = [];
  if (finished) cl.push(`${finished} finished worktree${finished > 1 ? 's' : ''}`);
  if (mergedL.length) cl.push(`${mergedL.length} merged branch${mergedL.length > 1 ? 'es' : ''}`);
  const [at, ...sub] = (log || '').split('\t');
  return {
    name, place, path: dir, inRoot, stack: { 'frappe-dev': 'Frappe', 'medusa-dev': 'Medusa', 'nextjs-js': 'Next.js', 'rust-dev': 'Rust' }[stackSkill(dir)] || 'Other',
    kit: exists(path.join(dir, 'STATUS.md')) || exists(path.join(dir, '.claude', 'gate')),
    branch: branch || '(no branch)', changed: lines(status).length, unpushed: Number(up || 0), noRemote: !remotes, stashes: lines(stash).length,
    worktrees: trees, unmerged: lines(unmerged).filter((b) => !skip(b)), merged: mergedL,
    last: at ? { at, subject: sub.join('\t') } : null,
    now: section(st, 'Now'), next: next.filter((l) => !OWNER.test(l)), ask: next.filter((l) => OWNER.test(l)),
    programs: progs.filter((p) => path.resolve(p.repo) === dir).map(({ repo, ...p }) => p),
    sessions: sess.filter((s) => s.cwd === dir || s.cwd.startsWith(dir + path.sep)).map(({ cwd, ...s }) => s).slice(0, 5),
    cleanup: { n: finished + mergedL.length, what: cl.join(', ') },
  };
}

/** Every project, newest activity first. */
export async function work({ cfg = localConfig(), days = 14 } = {}) {
  const roots = liveRoots(cfg);
  const sess = sessions({ days }), progs = pending();
  const dirs = new Set(projectDirs(cfg));
  let outside = 0;
  const tops = await pool([...new Set(sess.map((s) => s.cwd))].filter((c) => exists(c)), 8, (c) => gitA(c, 'rev-parse', '--path-format=absolute', '--git-common-dir'));
  for (const t of tops) { if (!t || path.basename(t) !== '.git') continue; const d = path.dirname(t); if (!dirs.has(d) && !/Application Support[\\/]Claude|[\\/]\.claude[\\/]/.test(d)) { dirs.add(d); outside++; } }
  for (const p of progs) dirs.add(path.resolve(p.repo));
  const list = (await pool([...dirs].filter((d) => exists(d)), 8, (d) => project(d, { sess, progs, roots }))).filter(Boolean);
  const when = (p) => Math.max(Date.parse(p.last?.at || 0) || 0, ...p.sessions.map((s) => Date.parse(s.at)));
  return { projects: list.sort((a, b) => when(b) - when(a)), outside, at: new Date().toISOString() };
}
