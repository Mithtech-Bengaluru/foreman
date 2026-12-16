// The coding folders of this computer: one list (`codingRoots` in foreman.local.json; `codingRoot` stays its first
// entry), the projects under them, and a scan that finds projects on the internal drive and external ones.
// The scan only reads. It adds a folder when the user ticks it, and later by itself once a scan was used
// (`autoScan`); a removed folder is remembered (`ignoredFolders`) and never comes back by itself.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { HOME, IS_WIN, exists, run, localConfig, saveLocalConfig } from './common.mjs';
import { findRepos } from './git.mjs';

const real = (p) => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };
export const expand = (p) => path.resolve(String(p).replace(/^~(?=$|[\\/])/, HOME));
const inside = (child, parent) => child === parent || child.startsWith(parent.endsWith(path.sep) ? parent : parent + path.sep);
const uniq = (l) => [...new Set(l)];

/** The folders, as set: a folder on a drive that is not plugged in stays in the list. */
export const codingRoots = (cfg = localConfig()) => uniq((cfg.codingRoots?.length ? cfg.codingRoots : cfg.codingRoot ? [cfg.codingRoot] : []).map(expand));
/** The ones that are there now, without those inside another one. */
export const liveRoots = (cfg = localConfig()) => { const l = codingRoots(cfg).filter(exists); return l.filter((r) => !l.some((o) => o !== r && inside(r, o))); };

/** Every project under the folders; a folder that is itself a repository is one project. */
export const projectDirs = (cfg = localConfig()) => uniq(liveRoots(cfg).flatMap((r) => (exists(path.join(r, '.git')) ? [r] : findRepos(r).map((x) => path.join(r, x)))));

/** How a project is named on screen: from the first folder, else from home, else its full path. `projectPath` undoes it. */
export function projectName(dir, cfg = localConfig()) {
  const first = liveRoots(cfg)[0];
  const n = first && dir !== first && inside(dir, first) ? path.relative(first, dir) : dir !== HOME && inside(dir, HOME) ? `~/${path.relative(HOME, dir)}` : dir;
  return n.split(path.sep).join('/');
}
export const projectPath = (name, cfg = localConfig()) => (/^~(?=$|\/)/.test(name) ? expand(name) : path.resolve(liveRoots(cfg)[0] || HOME, name));

// ---------- the list ----------
function save(cfg, roots, more = {}) {
  const list = uniq(roots.map(expand));
  const next = { ...cfg, ...more, codingRoots: list, codingRoot: list[0] };
  if (!list.length) delete next.codingRoot;
  saveLocalConfig(next);
  return next;
}
export function addFolders(folders, cfg = localConfig()) {
  const add = folders.map(expand);
  for (const f of add) if (!exists(f) || !fs.statSync(f).isDirectory()) throw new Error(`Not a folder: ${f}`);
  return save(cfg, [...codingRoots(cfg), ...add], { ignoredFolders: (cfg.ignoredFolders || []).filter((i) => !add.some((f) => inside(expand(i), f) || inside(f, expand(i)))) });
}
export function removeFolder(folder, cfg = localConfig()) {
  const gone = expand(folder);
  return save(cfg, codingRoots(cfg).filter((r) => r !== gone), { ignoredFolders: uniq([...(cfg.ignoredFolders || []), gone]) });
}

/** Folders offered by a scan that the user did not take: they are never added by themselves. */
export function ignoreFolders(folders, cfg = localConfig()) {
  return save(cfg, codingRoots(cfg), { ignoredFolders: uniq([...(cfg.ignoredFolders || []), ...folders.map(expand)]) });
}

// ---------- the scan ----------
const SKIP = /^(\..*|node_modules|vendor|cache|caches|toolchains|target|venv|env|Pods|__pycache__|Library|Applications|System|AppData|Windows|Program Files( \(x86\))?|ProgramData|\$RECYCLE\.BIN|System Volume Information|lost\+found|.*\.(app|photoslibrary|backupdb)|.*-worktrees|.*backups?.*|.*time ?machine.*|_?archived?)$/i;
const NETWORK = /\b(smbfs|cifs|nfs4?|afpfs|webdav|sshfs|fuse\.sshfs|9p)\b/;

/** Where to look: the home folder and every local drive that is plugged in. Network shares are left out. */
export function drives() {
  if (process.env.FOREMAN_SCAN_ROOTS) return process.env.FOREMAN_SCAN_ROOTS.split(path.delimiter).filter(exists).map(real);
  const out = [HOME];
  if (IS_WIN) {
    const r = run('powershell', ['-NoProfile', '-Command', 'Get-CimInstance Win32_LogicalDisk | Where-Object { $_.DriveType -in 2,3 } | ForEach-Object { $_.DeviceID }']);
    out.push(...r.out.split(/\r?\n/).map((d) => d.trim()).filter((d) => /^[A-Z]:$/i.test(d) && !HOME.toUpperCase().startsWith(d.toUpperCase())).map((d) => `${d}\\`));
  } else {
    const mounts = process.platform === 'linux' ? (() => { try { return fs.readFileSync('/proc/mounts', 'utf8'); } catch { return ''; } })() : run('mount', []).out;
    const network = mounts.split('\n').filter((l) => NETWORK.test(l)).map((l) => (process.platform === 'linux' ? l.split(' ')[1] : (l.match(/ on (.+) \(/) || [])[1]));
    const bases = process.platform === 'darwin' ? ['/Volumes'] : [`/media/${os.userInfo().username}`, `/run/media/${os.userInfo().username}`, '/mnt'];
    for (const b of bases) {
      let ents = []; try { ents = fs.readdirSync(b, { withFileTypes: true }); } catch { continue; }
      // the start disk shows up under /Volumes as a link: the home folder already covers it
      for (const e of ents) { const p = path.join(b, e.name); if (e.isDirectory() && !SKIP.test(e.name) && !network.includes(p)) out.push(p); }
    }
  }
  return uniq(out.map(real));
}

/** Git repositories under the starting points. A repository is not searched further. */
export function findProjects(starts = drives(), { maxDepth = 6, ms = 180000 } = {}) {
  const found = [], seen = new Set(), until = Date.now() + ms;
  let complete = true;
  const walk = (dir, depth) => {
    if (seen.has(dir)) return;
    seen.add(dir);
    if (Date.now() > until) { complete = false; return; }
    let ents; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    if (ents.some((e) => e.name === '.git' && e.isDirectory())) { found.push(dir); return; }
    if (depth >= maxDepth) return;
    for (const e of ents) if (e.isDirectory() && !SKIP.test(e.name)) walk(path.join(dir, e.name), depth + 1);
  };
  for (const s of starts) walk(s, 0);
  return { projects: found.sort(), complete };
}

/** The folders that hold them. A project right in the home folder or on a drive's top is its own folder. */
export function group(projects, starts) {
  const by = new Map();
  for (const p of projects) { const parent = path.dirname(p), key = starts.includes(parent) || starts.includes(p) ? p : parent; by.set(key, [...(by.get(key) || []), p]); }
  const keys = [...by.keys()].sort();
  for (const k of keys) { const top = keys.find((o) => o !== k && by.has(o) && inside(k, o) && !by.get(o).includes(o)); if (top && by.has(k)) { by.get(top).push(...by.get(k)); by.delete(k); } }
  return [...by].map(([folder, l]) => ({ path: folder, count: l.length, names: l.slice(0, 3).map((p) => path.basename(p)) })).sort((a, b) => b.count - a.count || a.path.localeCompare(b.path));
}

/** A scan for the user to choose from: what is found, and what is in the list already. */
export function scan(cfg = localConfig()) {
  const starts = drives(), r = findProjects(starts), have = liveRoots(cfg).map(real);
  return { folders: group(r.projects, starts).map((f) => ({ ...f, added: have.some((h) => inside(f.path, h)) })), projects: r.projects.length, drives: starts, complete: r.complete };
}

/** At most once a day after the user used a scan: add the folders of projects that are new. */
export function autoAdd(cfg = localConfig(), { now = Date.now() } = {}) {
  if (!cfg.autoScan || now - Date.parse(cfg.lastScan || 0) < 864e5) return [];
  const starts = drives(), have = liveRoots(cfg).map(real), ignored = (cfg.ignoredFolders || []).map(expand).map(real);
  const fresh = findProjects(starts).projects.filter((p) => !have.some((h) => inside(p, h)) && !ignored.some((i) => inside(p, i)));
  // never a folder that would bring an ignored one with it: then each new project is added by itself
  const add = group(fresh, starts).flatMap((f) => (ignored.some((i) => inside(i, f.path)) ? fresh.filter((p) => inside(p, f.path)) : [f.path]));
  const latest = localConfig();
  save(latest, [...codingRoots(latest), ...add], { lastScan: new Date(now).toISOString() });
  return add;
}

/** The system's own folder picker. [] when the user cancels. */
export function pickFolders() {
  let r;
  if (process.platform === 'darwin') r = run('osascript', ['-e', 'activate', '-e', 'set l to choose folder with prompt "Add coding folders" with multiple selections allowed', '-e', 'set t to ""', '-e', 'repeat with f in l', '-e', 'set t to t & POSIX path of f & linefeed', '-e', 'end repeat', '-e', 't'], { timeout: 600000 });
  else if (IS_WIN) r = run('powershell', ['-NoProfile', '-STA', '-Command', "Add-Type -AssemblyName System.Windows.Forms; $d = New-Object System.Windows.Forms.FolderBrowserDialog; if ($d.ShowDialog() -eq 'OK') { $d.SelectedPath }"], { timeout: 600000 });
  else {
    r = run('zenity', ['--file-selection', '--directory', '--multiple', '--separator=\n', '--title=Add coding folders'], { timeout: 600000 });
    if (r.code !== 0 && !r.out) r = run('kdialog', ['--getexistingdirectory', HOME], { timeout: 600000 });
  }
  return r.code === 0 ? r.out.split(/\r?\n/).map((l) => l.trim().replace(/(.)[\\/]$/, '$1')).filter((l) => l && exists(l)) : [];
}
