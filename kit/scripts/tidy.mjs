#!/usr/bin/env node
// Tidy one repo and this computer's old kit files. A person runs it in a terminal, so it uses no tokens.
//   node kit/scripts/tidy.mjs [work|rules|deps|disk|lessons|kit] [--dir <repo>]           findings only, changes nothing
//   node kit/scripts/tidy.mjs --apply [work|disk|kit] [--dir <repo>]   asks y/n per area, then cleans what is safe
//   node kit/scripts/tidy.mjs --merged [--into <branch>] [--dir <repo>]      after orchestrate and consolidate: no questions, one line of output
//   node kit/scripts/tidy.mjs --json [--dir <repo>]      what can go and what stays, for Foreman
//   node kit/scripts/tidy.mjs --pick [--dir <repo>]      removes the ids given on standard input, after checking each again
// --merged removes only merged branches and clean worktrees of merged work that no program uses. A branch without
// a commit of its own is kept: it may be new work that has not started. The user's request to consolidate, or their
// yes at the end of a program, is the yes for this; nothing else may call it.
// --apply removes only: merged branches, clean worktrees of merged branches, ignored build folders, Rust builds older
// than 30 days, and old kit copies (the newest three stay). It never touches stashes, unmerged or uncommitted work,
// packages or instruction text: those are findings for you, or for /foreman:tidy. It needs a real terminal.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import readline from 'node:readline/promises';
import { KIT, REPO, CLAUDE_DIR, run, git, exists, readText, readJSON, localConfig } from '../lib/common.mjs';
import { loadRules } from '../lib/rulesrc.mjs';
import { similar } from '../lib/inbox.mjs';
import { problems, words } from '../lib/inventory.mjs';

const AREAS = ['work', 'rules', 'deps', 'disk', 'lessons', 'kit'];
const args = process.argv.slice(2), di = args.indexOf('--dir');
const pick = args.filter((a, i) => !a.startsWith('--') && !['--dir', '--into'].includes(args[i - 1]));
const bad = pick.find((a) => !AREAS.includes(a));
if (bad) { console.error(`unknown area ${bad}; areas: ${AREAS.join(' ')}`); process.exit(2); }
const start = path.resolve(di >= 0 ? args[di + 1] || '.' : '.');
const top = git(start, 'rev-parse', '--show-toplevel').out;
if (!top) { console.error(`tidy: ${start} is not inside a git repo`); process.exit(2); }
const lines = (s) => s.split('\n').filter(Boolean);
const tracked = lines(git(top, 'ls-files').out);

const into = args.includes('--into') ? args[args.indexOf('--into') + 1] : null;
const mainBranch = () => into || git(top, 'symbolic-ref', '--short', 'refs/remotes/origin/HEAD').out.replace(/^origin\//, '') || 'main';
// ignored, rebuildable folders over 50 MB: [bytes, path in the repo]
function folders() {
    const NAMES = new Set(['node_modules', 'target', 'dist', 'build', '.next', '.turbo', 'coverage', '.venv', '__pycache__']);
    const found = [];
    const size = (d) => { let n = 0; for (const e of safe(d)) { const p = path.join(d, e.name); if (e.isDirectory()) n += size(p); else if (e.isFile()) try { n += fs.lstatSync(p).size; } catch { /* gone */ } } return n; };
    const safe = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }); } catch { return []; } };
    const walk = (d, depth) => { if (depth > 4) return; for (const e of safe(d)) { if (!e.isDirectory() || e.name === '.git') continue; const p = path.join(d, e.name); if (NAMES.has(e.name) && git(top, 'check-ignore', '-q', p).code === 0) found.push([size(p), path.relative(top, p)]); else walk(p, depth + 1); } };
    walk(top, 0);
    return found.filter(([n]) => n > 50e6).sort((a, b) => b[0] - a[0]);
  }
// old backups and copies that a kit install made: the newest three of each kind stay; and plugin versions not in use
function oldKit() {
  const ls = (d) => { try { return fs.readdirSync(d); } catch { return []; } };
  const kinds = {};
  for (const f of ls(CLAUDE_DIR)) { const m = f.match(/^(CLAUDE\.md|settings\.json)\.bak-\d{4}-\d\d-\d\d$/); if (m) (kinds[m[1]] ||= []).push(path.join(CLAUDE_DIR, f)); }
  const old = path.join(CLAUDE_DIR, 'foreman-old');
  kinds.old = ls(old).filter((f) => /^\d{8}-\d{6}$/.test(f)).map((f) => path.join(old, f));
  const cache = path.join(CLAUDE_DIR, 'plugins', 'cache', 'foreman', 'foreman');
  const used = (readJSON(path.join(CLAUDE_DIR, 'plugins', 'installed_plugins.json'), {}).plugins?.['foreman@foreman'] || []).map((x) => x.version);
  const before = path.join(CLAUDE_DIR, 'plugins', 'cache', 'mithtech-kit'); // the plugin under its old name
  const stale = exists(before) && !readJSON(path.join(CLAUDE_DIR, 'plugins', 'installed_plugins.json'), {}).plugins?.['mithtech@mithtech-kit'] ? [before] : [];
  return { copies: Object.values(kinds).flatMap((l) => l.sort().slice(0, -3)), plugins: [...stale, ...(used.length ? ls(cache).filter((v) => /^\d+\.\d+\.\d+$/.test(v) && !used.includes(v)).map((v) => path.join(cache, v)) : [])] };
}
// git calls a new branch merged too. It has no work of its own while its tip is still the commit it was created on.
function notStarted(b) {
  const tip = git(top, 'rev-parse', `refs/heads/${b}`).out, log = lines(git(top, 'reflog', 'show', '--format=%H', `refs/heads/${b}`).out);
  if (log.length) return log.at(-1) === tip;
  return lines(git(top, 'rev-list', '--first-parent', '--max-count=5000', mainBranch()).out).includes(tip); // no history kept: on the main line means nothing of its own
}
// true when a worktree holds ignored files that no build brings back: a local database, settings, keys, results
const REBUILT = /(^|\/)(node_modules|target|dist|build|\.next|\.turbo|coverage|\.venv|venv|__pycache__|\.pytest_cache|\.ruff_cache|\.mypy_cache|\.cache|\.vite|test-results|playwright-report)\/|\.(pyc|log|tsbuildinfo)$|(^|\/)\.DS_Store$|(^|\/)next-env\.d\.ts$|^\.claude\/(owns\.txt|tasks\/|index\/)|^\.impeccable\//;
function ignoredWork(dir) {
  const ls = (...a) => git(dir, 'ls-files', '--others', '--ignored', '--exclude-standard', ...a);
  const all = ls('--directory'); if (all.code) return true;
  // git shows a folder as one line when everything in it is ignored: look inside the ones that can hold the kit's notes
  const list = lines(all.out).flatMap((f) => (f === '.claude/' ? lines(ls('--', '.claude').out) : [f]));
  return list.some((f) => !REBUILT.test(f));
}
// merged branches, and worktrees that hold nothing unsaved and whose branch is merged
function mergedWork() {
  const main = mainBranch(), cur = git(top, 'rev-parse', '--abbrev-ref', 'HEAD').out;
  const merged = new Set(lines(git(top, 'branch', '--format=%(refname:short)', '--merged', main).out).filter((b) => b !== main && b !== cur && !b.startsWith('(') && !notStarted(b)));
  const trees = [], held = new Set();
  for (const b of git(top, 'worktree', 'list', '--porcelain').out.split('\n\n').slice(1)) {
    const dir = (b.match(/^worktree (.+)$/m) || [])[1], br = (b.match(/^branch refs\/heads\/(.+)$/m) || [])[1];
    if (!dir) continue;
    const st = git(dir, 'status', '--porcelain');
    // git deletes ignored files with the worktree: one that holds any outside build folders and the kit's own notes stays
    if (ignoredWork(dir)) { if (br) held.add(br); continue; }
    if (br && merged.has(br) && st.code === 0 && !st.out && !/^locked/m.test(b)) trees.push([dir, br]); else if (br) held.add(br);
  }
  return { trees, branches: [...merged].filter((b) => !held.has(b)) };
}

// folders that running programs work in (a live Claude session keeps its worktree as its current folder)
function busyFolders() {
  if (process.platform === 'linux') { const out = []; for (const p of fs.readdirSync('/proc').filter((x) => /^\d+$/.test(x))) try { out.push(fs.readlinkSync(`/proc/${p}/cwd`)); } catch { /* not ours */ } return out; }
  if (process.platform === 'darwin') return run('lsof', ['-a', '-d', 'cwd', '-F', 'n']).out.split('\n').filter((l) => l[0] === 'n').map((l) => l.slice(1));
  return [];
}
const real = (d) => { try { return fs.realpathSync(d); } catch { return d; } };
function inUse(d, busy) {
  if (process.platform !== 'win32') return busy.some((b) => b === real(d) || b.startsWith(real(d) + path.sep));
  // Windows does not let a folder be renamed while a program uses it: try, and put the name back
  const t = `${d}.tidy-check`;
  try { fs.renameSync(d, t); } catch { return true; }
  fs.renameSync(t, d); return false;
}
// merged work without the folders in use: { trees, branches, held }
function freeWork() {
  const busy = busyFolders(), w = mergedWork(), used = w.trees.filter(([d]) => inUse(d, busy)), held = used.map(([, b]) => b);
  return { trees: w.trees.filter((x) => !used.includes(x)), branches: w.branches.filter((b) => !held.includes(b)), held };
}
function removeMerged({ trees, branches }) {
  let n = 0; const kept = [];
  for (const [d] of trees) { const r = git(top, 'worktree', 'remove', d); if (r.code) kept.push(`${d}: ${r.err.split('\n')[0]}`); else n++; }
  for (const b of branches) { const r = git(top, 'branch', '-d', b); if (r.code) kept.push(`${b}: ${r.err.split('\n')[0]}`); else n++; }
  return { n, kept };
}
function merged() {
  const w = freeWork(), { n, kept } = removeMerged(w);
  const left = scan.work().filter((l) => !/^merged branch/.test(l)).length;
  console.log(`tidy: ${n} merged branch(es) and worktree(s) removed${w.held.length ? `; in use, kept: ${w.held.join(', ')}` : ''}${kept.length ? `; kept: ${kept.join('; ')}` : ''}${left ? `; ${left} left to look at: node ${KIT}/scripts/tidy.mjs work` : ''}`);
}

// what may go right now: { id, kind, name, place, bytes }
function removable() {
  const w = freeWork(), o = oldKit(), id = (k, p) => crypto.createHash('sha1').update(`${k}|${p}`).digest('hex').slice(0, 12), out = [];
  const put = (kind, name, place, act, bytes = 0) => out.push({ id: id(kind, place), kind, name, place, bytes, act });
  for (const [d, b] of w.trees) put('Worktree', b, d, () => { const r = git(top, 'worktree', 'remove', d); if (r.code) throw new Error(r.err.split('\n')[0]); });
  for (const b of w.branches) put('Merged branch', b, `${top}#${b}`, () => { const r = git(top, 'branch', '-d', b); if (r.code) throw new Error(r.err.split('\n')[0]); });
  const del = (p) => () => { fs.rmSync(p, { recursive: true }); };
  for (const [n, p] of folders()) put('Build folder', p, path.join(top, p), del(path.join(top, p)), n);
  for (const f of o.copies) put('Old kit copy', path.basename(f), f, del(f));
  for (const f of o.plugins) put('Old plugin version', path.basename(f), f, del(f));
  return { out, held: w.held };
}
function removePicked(ids) {
  const { out } = removable(), done = [];
  // worktrees go before the branches they hold
  for (const x of out.filter((y) => ids.includes(y.id))) { try { x.act(); done.push({ id: x.id, name: x.name, ok: true }); } catch (e) { done.push({ id: x.id, name: x.name, ok: false, why: e.message }); } }
  for (const i of ids) if (!done.some((x) => x.id === i)) done.push({ id: i, name: i, ok: false, why: 'it changed since the scan, so it stays' });
  return done;
}

async function apply(areas) {
  if (!process.stdin.isTTY && !process.env.FOREMAN_TIDY_TEST) { console.error('tidy --apply asks you before each step, so run it yourself in a terminal'); process.exit(2); }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answers = rl[Symbol.asyncIterator]();
  const yes = async (what, list) => {
    console.log(`\n${what}:`); for (const x of list) console.log(`- ${x}`);
    process.stdout.write('Remove these? [y/N] ');
    return /^y(es)?$/i.test(String((await answers.next()).value || '').trim());
  };
  let n = 0;
  const rm = (p) => { try { fs.rmSync(p, { recursive: true, force: true }); n++; } catch (e) { console.log(`could not remove ${p}: ${e.message}`); } };
  if (areas.includes('work')) {
    const { trees, branches, held } = freeWork();
    if (held.length) console.log(`in use, kept: ${held.join(', ')}`);
    if (trees.length || branches.length) {
      if (await yes('Merged work', [...trees.map(([d, b]) => `worktree ${d} (${b})`), ...branches.map((b) => `branch ${b}`)])) {
        const r = removeMerged({ trees, branches }); n += r.n; for (const k of r.kept) console.log(`kept ${k}`);
      }
    }
  }
  if (areas.includes('disk')) {
    const f = folders();
    if (f.length && await yes('Build folders (they come back with the next install or build; stop running apps first)', f.map(([s, p]) => `${(s / 1e9).toFixed(2)} GB ${p}`))) for (const [, p] of f) rm(path.join(top, p));
    else if (exists(path.join(top, 'Cargo.toml')) && exists(path.join(top, 'target')) && run('cargo-sweep', ['--version']).code === 0 && await yes('Rust build files', ['everything in target/ not used for 30 days'])) { const r = run('cargo', ['sweep', '--time', '30'], { cwd: top, timeout: 600000 }); console.log(r.out || r.err); n++; }
  }
  if (areas.includes('kit')) {
    const o = oldKit();
    if (o.copies.length && await yes('Old kit copies (the newest three of each kind stay)', o.copies)) o.copies.forEach(rm);
    if (o.plugins.length && await yes('Old plugin versions (close Claude Code first)', o.plugins)) o.plugins.forEach(rm);
  }
  rl.close();
  console.log(`\ntidy: ${n ? `${n} item(s) removed` : 'nothing removed'}. For the rest, run it without --apply.`);
}

const scan = {
  work() {
    const out = [];
    const main = mainBranch();
    const cur = git(top, 'rev-parse', '--abbrev-ref', 'HEAD').out;
    for (const b of lines(git(top, 'branch', '--format=%(refname:short)', '--merged', main).out)) if (b !== main && b !== cur && !b.startsWith('(')) out.push(notStarted(b) ? `branch without commits of its own: ${b}` : `merged branch: ${b}`);
    for (const b of lines(git(top, 'branch', '--format=%(refname:short)', '--no-merged', main).out)) if (b !== cur && !b.startsWith('(')) out.push(`unmerged branch: ${b}`);
    for (const w of lines(git(top, 'worktree', 'list', '--porcelain').out).filter((l) => l.startsWith('worktree ')).slice(1)) out.push(`worktree: ${w.slice(9)}`);
    for (const s of lines(git(top, 'stash', 'list').out)) out.push(`stash: ${s}`);
    return out;
  },
  rules() {
    const out = [];
    for (const f of ['HANDOFF.md', 'pending_work']) if (exists(path.join(top, f))) out.push(`old state file: ${f} (merge into STATUS.md)`);
    // problems() owns the checks: repeats of kit rules, retired ids, conflicts, files too long (Foreman shows the same)
    const entries = loadRules().groups.flatMap((g) => g.rules).map((r) => ({ id: `rule:${r.id}`, type: 'Rule', key: r.id, text: r.text, words: words(r.text) }));
    for (const f of tracked.filter((x) => /(^|\/)(CLAUDE|AGENTS)(\.local)?\.md$|(^|\/)\.claude\/rules\/.*\.md$/.test(x))) { const t = readText(path.join(top, f)); entries.push({ id: f, type: /\.claude\/rules\//.test(f) ? 'Path rule' : /AGENTS/.test(f) ? 'Other AI tools' : 'Project file', text: t, words: words(t) }); }
    if (exists(path.join(top, 'STATUS.md'))) entries.push({ id: 'STATUS.md', type: 'Status', text: readText(path.join(top, 'STATUS.md')) });
    for (const p of problems({ entries })) out.push(p.kind === 'Repeat' ? `${p.id}:${p.line} repeats ${p.rule}: ${p.quote.slice(0, 80)}` : p.kind === 'Outdated' ? `${p.id}:${p.line} names retired rule ${p.text.match(/rule (\w+)/)[1]}` : `${p.id}${p.line ? `:${p.line}` : ''} ${p.text.toLowerCase()}`);
    return out;
  },
  deps() {
    const out = [];
    // Knip knows imports, scripts and config files; the text search below is for computers without it
    const k = tracked.includes('package.json') && !process.env.FOREMAN_NO_KNIP ? run('knip', ['--dependencies', '--no-exit-code', '--reporter', 'json'], { cwd: top, timeout: 300000, maxBuffer: 64 << 20 }) : null;
    let found = null; try { found = JSON.parse(k.out).issues; } catch { /* not installed, or it could not read the repo */ }
    if (found) { for (const x of found) for (const d of [...(x.dependencies || []), ...(x.devDependencies || [])]) out.push(`${x.file}: unused package ${d.name} (Knip)`); return out; }
    for (const f of tracked.filter((x) => /(^|\/)package\.json$/.test(x)).slice(0, 40)) {
      const dir = path.dirname(f), p = readJSON(path.join(top, f), {}), scripts = JSON.stringify(p.scripts || {});
      for (const d of Object.keys({ ...p.dependencies, ...p.devDependencies })) {
        if (d.startsWith('@types/') || scripts.includes(d.split('/').pop())) continue;
        const r = git(top, 'grep', '-lF', '-e', d, '--', dir, ':(exclude,glob)**/package.json', ':(exclude,glob)**/*lock*', ':(exclude,glob)**/*.md');
        if (!r.out) out.push(`${f}: no tracked file names ${d}`);
      }
    }
    return out;
  },
  disk() {
    return folders().map(([n, p]) => `${(n / 1e9).toFixed(2)} GB ${p}`);
  },
  kit() {
    const o = oldKit();
    return [...o.copies.map((f) => `old kit copy: ${f}`), ...o.plugins.map((f) => `old plugin version: ${f}`)];
  },
  lessons() {
    const out = [], pend = path.join(localConfig().kitPath || REPO, 'inbox', 'pending');
    const n = exists(pend) ? fs.readdirSync(pend).filter((f) => f.endsWith('.json')).length : 0;
    if (n) out.push(`${n} lesson(s) wait to be sent: node ${KIT}/scripts/contribute.mjs flush`);
    if (fs.realpathSync(top) === fs.realpathSync(REPO)) {
      const L = loadRules().lessons;
      L.forEach((a, i) => L.slice(i + 1).forEach((b) => { if (similar(a.text, b.text) > 0.6) out.push(`near-duplicate lessons: ${a.id}, ${b.id}`); }));
    }
    return out;
  },
};
if (args.includes('--json')) { const { out, held } = removable(); console.log(JSON.stringify({ items: out.map(({ act, ...x }) => x), keep: [...scan.work().filter((l) => !/^merged branch|^worktree/.test(l)), ...held.map((b) => `in use by a program: ${b}`)] })); process.exit(0); }
if (args.includes('--pick')) { console.log(JSON.stringify(removePicked(fs.readFileSync(0, 'utf8').split(/\s+/).filter((x) => /^[0-9a-f]{12}$/.test(x))))); process.exit(0); }
if (args.includes('--merged')) { merged(); process.exit(0); }
if (args.includes('--apply')) {
  const can = ['work', 'disk', 'kit'], no = pick.find((x) => !can.includes(x));
  if (no) { console.error(`--apply cannot clean ${no}: it needs your judgement. Run the scan, or /foreman:tidy ${no}`); process.exit(2); }
  await apply(pick.length ? pick : can);
  process.exit(0);
}
for (const a of pick.length ? pick : AREAS) {
  const f = scan[a]();
  console.log(`${a}: ${f.length ? `${f.length} finding(s)` : 'clean'}`);
  for (const x of f.slice(0, 30)) console.log(`- ${x}`);
  if (f.length > 30) console.log(`- ... ${f.length - 30} more; run this area alone after the first fixes`);
}
