// Shared helpers for kit scripts and hooks. Node only, no dependencies.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Variables under the old MITHTECH_ prefix still work for one release (renamed in 3.0.0).
for (const [k, v] of Object.entries(process.env)) if (k.startsWith('MITHTECH_')) process.env[`FOREMAN_${k.slice(9)}`] ??= v;

export const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const REPO = path.dirname(KIT);
export const HOME = os.homedir();
export const CLAUDE_DIR = process.env.CLAUDE_CONFIG_DIR || path.join(HOME, '.claude');
export const LOCAL_CFG = path.join(CLAUDE_DIR, 'foreman.local.json');
export const STATE = path.join(CLAUDE_DIR, 'foreman.state.json');
export const MANIFEST = path.join(CLAUDE_DIR, 'foreman.manifest.json');
export const CONFLICT_LOG = path.join(CLAUDE_DIR, 'foreman-conflicts.log');
export const IS_WIN = process.platform === 'win32';

export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const exists = (p) => { try { fs.accessSync(p); return true; } catch { return false; } };

export function readJSON(p, fallback = null) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return fallback; }
}
export function writeJSON(p, data) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const text = JSON.stringify(data, null, 2) + '\n';
  // a reader sees the old file or the new one, never half of one; a link stays a link
  let to = p, mode; try { to = fs.realpathSync(p); mode = fs.statSync(to).mode & 0o777; } catch { /* a new file */ }
  const part = `${to}.${process.pid}.part`;
  try { fs.writeFileSync(part, text, mode === undefined ? {} : { mode }); fs.renameSync(part, to); } catch (e) {
    fs.rmSync(part, { force: true });
    if (!IS_WIN) throw e;
    fs.writeFileSync(to, text); // Windows refuses to replace a file that another program holds open
  }
}
export function readText(p, fallback = '') {
  try { return fs.readFileSync(p, 'utf8'); } catch { return fallback; }
}

// Back up a file once per day as <name>.bak-<date>; returns the backup path or null.
export function backup(p) {
  if (!exists(p)) return null;
  let b = `${p}.bak-${today()}`;
  if (exists(b)) return b; // first backup of the day is the pre-kit state
  fs.copyFileSync(p, b);
  const m = readJSON(MANIFEST, { backups: [], created: [] });
  m.backups.push({ file: p, backup: b, date: new Date().toISOString() });
  writeJSON(MANIFEST, m);
  return b;
}
export function recordCreated(p) {
  const m = readJSON(MANIFEST, { backups: [], created: [] });
  if (!m.created.includes(p)) m.created.push(p);
  writeJSON(MANIFEST, m);
}

// Windows needs the shell to find .cmd shims (claude, gh, npm), but the shell joins arguments with
// plain spaces. Quote each argument that has spaces, quotes or shell characters, so a value like
// `!node "C:/kit/ship.mjs"` or `Reply with OK only.` reaches the program as one argument. The program
// path is quoted too (process.execPath is often C:\Program Files\nodejs\node.exe).
export const winQuote = (a) => (a === '' ? '""' : /[\s"&|<>^()%!,;=]/.test(a) ? `"${String(a).replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/, '$1$1')}"` : a);
export function run(cmd, args, opts = {}) {
  const r = spawnSync(IS_WIN ? winQuote(cmd) : cmd, IS_WIN ? args.map(winQuote) : args, { encoding: 'utf8', shell: IS_WIN, timeout: opts.timeout ?? 60000, maxBuffer: 256 << 20, ...opts });
  // output that was cut must never pass for the whole of it
  if (r.error?.code === 'ENOBUFS') return { code: 1, out: '', err: `${cmd}: too much output, so it was not read` };
  return { code: r.status ?? 1, out: (r.stdout || '').trim(), err: (r.stderr || '').trim() };
}
export const git = (cwd, ...args) => run('git', ['-C', cwd, ...args]);

// True when the local config is there and cannot be read: its protected sites are then unknown.
let unreadable = false;
export function localConfigBroken() {
  let text; try { text = fs.readFileSync(LOCAL_CFG, 'utf8'); } catch { return false; }
  try { JSON.parse(text); return false; } catch { return true; }
}
export function localConfig() {
  unreadable = localConfigBroken();
  // the old file name, until install.mjs has moved it (3.x only): the guard must not lose the protected sites
  return readJSON(LOCAL_CFG, null) ?? readJSON(path.join(CLAUDE_DIR, 'mithtech-kit.local.json'), {});
}
export function saveLocalConfig(cfg) {
  // what was read may be empty for this reason: saving it would lose every setting
  if (unreadable || localConfigBroken()) throw new Error(`${LOCAL_CFG} is not valid JSON; nothing was saved. Repair it, then try again`);
  writeJSON(LOCAL_CFG, cfg);
}

export function readStdin() {
  try { return fs.readFileSync(0, 'utf8'); } catch { return ''; }
}

// Minimal glob to RegExp: **, *, ?, and {a,b}. Paths use forward slashes.
export function globToRegex(glob) {
  let g = glob.trim().replace(/\\/g, '/').replace(/^\.\//, '');
  let re = '';
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === '*') {
      if (g[i + 1] === '*') { re += '.*'; i++; if (g[i + 1] === '/') i++; }
      else re += '[^/]*';
    } else if (c === '?') re += '[^/]';
    else if (c === '{') { const end = g.indexOf('}', i); re += '(' + g.slice(i + 1, end).split(',').map(esc).join('|') + ')'; i = end; }
    else re += esc(c);
  }
  if (g.endsWith('/')) re += '.*';
  return new RegExp('^' + re + '$');
}
const esc = (s) => s.replace(/[.+^${}()|[\]\\]/g, '\\$&');

export function findUp(start, rel) {
  let d = path.resolve(start);
  for (;;) {
    const p = path.join(d, rel);
    if (exists(p)) return p;
    const up = path.dirname(d);
    if (up === d) return null;
    d = up;
  }
}

export function semverCmp(a, b) {
  const pa = a.replace(/^v/, '').split('.').map(Number), pb = b.replace(/^v/, '').split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  return 0;
}

export const kitVersion = () => readText(path.join(KIT, 'VERSION')).trim();
