#!/usr/bin/env node
// Remove an old kit (Mithtech kit or Foreman) from this computer and install the current one. macOS, Linux, Windows.
//   node kit/scripts/clean-install.mjs            show what would change; changes nothing
//   node kit/scripts/clean-install.mjs --apply    ask once, then do it
// Options: --dir <folder> (default ~/mithtech-kit), --repo <git address>, --no-tools (skip the developer tools).
//
// It removes only what the kit put there: its rules, permission rules, hooks, settings entries, skills and plugin.
// Your own rules, memories, projects and the local settings file stay. Removed files and old kit folders move to
// ~/.claude/foreman-old/<time>.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { spawnSync } from 'node:child_process';
import { CLAUDE_DIR as CLAUDE, HOME, IS_WIN, run, exists, readText, readJSON } from '../lib/common.mjs';
import { codingRoots } from '../lib/folders.mjs';

const REPOS = ['https://git.po5.in/mithtech/mithtech-claude-kit.git', 'https://github.com/Mithtech-Bengaluru/mithtech-claude-kit.git'];
const NAMES = ['mithtech-kit', 'foreman']; // marker and file prefixes, old and current
const PLUGINS = { 'mithtech@mithtech-kit': 'mithtech-kit', 'foreman@foreman': 'foreman' };
const LEFTOVERS = ['mithtech-livesync.lock', 'mithtech-livesync.state.json', 'mithtech-livesync.log', 'mithtech-livesync.err.log', 'mithtech-kit-stignore.log', 'foreman-stignore.log'];
const JOBS = ['in.mithtech.livesync', 'in.mithtech.stignore'];
process.env.GIT_TERMINAL_PROMPT = '0';

const args = process.argv.slice(2);
const val = (k) => { const i = args.lastIndexOf(k); return i >= 0 ? args[i + 1] : null; };
const stop = (m) => { console.error(m); process.exit(1); };
const at = (...p) => path.join(CLAUDE, ...p);
const fwd = (s) => String(s).replace(/\\/g, '/');
const ls = (d) => { try { return fs.readdirSync(d); } catch { return []; } };
const git = (d, ...a) => run('git', ['-C', d, ...a], { timeout: 300000 });
const real = (p) => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };
// The file's content, {} when missing; a broken file stops the run, so nothing is rewritten from a guess.
function json(f) {
  const t = readText(f);
  if (!t.trim()) return {};
  try { const d = JSON.parse(t); if (d && typeof d === 'object' && !Array.isArray(d)) return d; } catch { /* below */ }
  return stop(`STOP: ${f} is not valid JSON. Fix it first; nothing was changed.`);
}
function move(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  try { fs.renameSync(from, to); } catch (e) {
    if (e.code !== 'EXDEV') throw e;
    fs.cpSync(from, to, { recursive: true, verbatimSymlinks: true });
    fs.rmSync(from, { recursive: true, force: true });
  }
}

const isKit = (p) => exists(path.join(p, 'kit', 'install.mjs')) && exists(path.join(p, '.git'));
// Why a clone must stay where it is, or ''. Anything git cannot answer counts as a reason.
function unsafe(p) {
  const st = git(p, 'status', '--porcelain');
  if (st.code) return 'git cannot read it';
  if (st.out) return `${st.out.split('\n').length} changed or new file(s): ${st.out.split('\n')[0].trim().slice(0, 80)}`;
  if (git(p, 'stash', 'list').out) return 'it has stashed work';
  const u = git(p, 'log', '--branches', 'HEAD', '--not', '--remotes', '--tags', '--oneline');
  if (u.code || u.out) return 'it has commits that were never pushed';
  if (git(p, 'worktree', 'list').out.split('\n').length > 1) return 'other worktrees use it';
  return '';
}
function claudeRunning() {
  if (IS_WIN) return /claude\.exe/i.test(run('tasklist', ['/FI', 'IMAGENAME eq claude.exe']).out);
  return run('ps', ['-axo', 'comm=']).out.split('\n').some((n) => path.basename(n.trim()).toLowerCase() === 'claude');
}

function plan(target) {
  const settings = json(at('settings.json'));
  const cfg = {}, added = { allow: [], ask: [], deny: [] }, skills = new Set(), files = [];
  for (const n of NAMES) {
    Object.assign(cfg, json(at(`${n}.local.json`)));
    const man = readJSON(at(`${n}.manifest.json`), {});
    for (const k of Object.keys(added)) added[k].push(...(man.added?.[k] || []));
    if (exists(at(`${n}.manifest.json`))) files.push(`${n}.manifest.json`);
  }
  for (const f of ['mithtech-skills.local.json', 'foreman-skills.local.json']) {
    // an adopted skill was yours before the kit: it stays
    for (const [name, x] of Object.entries(readJSON(at(f), {}).installed || {})) if (!x.adopted && /^[a-z0-9][a-z0-9-]*$/.test(name) && exists(at('skills', name))) skills.add(name);
    if (exists(at(f))) files.push(f);
  }
  const p = { settings, skills: [...skills], files: [...files, ...LEFTOVERS.filter((f) => exists(at(f)))], keep: [], stop: [] };

  // old kit folders: the known places in the home folder, and the one the settings name; never a copy among the projects
  const coding = codingRoots(cfg).map(real), seen = new Set();
  const known = [cfg.kitPath, path.join(HOME, 'mithtech-claude-kit'), path.join(HOME, 'mithtech-kit'), path.join(HOME, 'foreman')].filter(Boolean);
  p.clones = [];
  for (const k of known) {
    if (!exists(k)) continue;
    const c = real(k);
    if (seen.has(c) || c === target || !isKit(c)) continue;
    seen.add(c);
    if (coding.some((r) => (c + path.sep).startsWith(r + path.sep))) continue;
    p.clones.push([c, unsafe(c)]);
  }

  let md = readText(at('CLAUDE.md'));
  p.blocks = 0;
  for (const n of NAMES) {
    const start = `<!-- ${n}:start -->`, end = `<!-- ${n}:end -->`;
    const count = md.split(start).length - 1;
    if (count !== md.split(end).length - 1) p.stop.push(`${at('CLAUDE.md')} has a broken kit block (start and end markers do not match)`);
    p.blocks += count;
    md = md.replace(new RegExp(`${start}[\\s\\S]*?${end}\\n?`, 'g'), '');
  }
  p.md = md.trim();

  // permission rules and hooks: those the kit recorded, and those that run from a kit folder
  const folders = [...new Set([...known, ...seen, target].map(fwd))];
  const inKit = (s, sub) => { const c = fwd(s); return folders.some((f) => c.includes(`${f}/kit/${sub}`)) || new RegExp(`(mithtech-kit|mithtech-claude-kit|foreman)/kit/${sub}`).test(c); };
  p.rules = {};
  for (const k of Object.keys(added)) {
    const have = settings.permissions?.[k] || [];
    p.rules[k] = have.filter((r) => added[k].includes(r) || inKit(r, ''));
    if (have.length - p.rules[k].length) p.keep.push(`${have.length - p.rules[k].length} of your own '${k}' permission rule(s)`);
  }
  p.statusline = inKit(settings.statusLine?.command || '', 'scripts/statusline\\.mjs') || inKit(settings.statusLine?.command || '', 'scripts/statusline.mjs');
  p.hooks = Object.values(settings.hooks || {}).flat().flatMap((g) => g?.hooks || []).filter((h) => inKit(h.command || '', 'hooks/'));
  const installed = readJSON(at('plugins', 'installed_plugins.json'), {}).plugins || {};
  const markets = readJSON(at('plugins', 'known_marketplaces.json'), {});
  p.plugins = Object.entries(PLUGINS).filter(([id, mkt]) => installed[id] || markets[mkt] || settings.enabledPlugins?.[id] !== undefined || settings.extraKnownMarketplaces?.[mkt]);

  if (p.md) p.keep.push(`${p.md.split('\n').length} line(s) of your own in CLAUDE.md`);
  if (NAMES.some((n) => exists(at(`${n}.local.json`)))) p.keep.push('the local settings file (this computer\'s kit settings)');
  const mem = ls(at('projects')).reduce((n, d) => n + ls(at('projects', d, 'memory')).filter((f) => f.endsWith('.md')).length, 0);
  if (mem) p.keep.push(`${mem} memory file(s)`);

  p.jobs = process.platform === 'darwin' ? JOBS.filter((j) => exists(path.join(HOME, 'Library', 'LaunchAgents', `${j}.plist`))) : [];
  p.cache = [['mithtech-kit', 'mithtech'], ['foreman', 'foreman']].flatMap(([m, n]) => ls(at('plugins', 'cache', m, n)).map((v) => at('plugins', 'cache', m, n, v)));

  if (exists(target)) {
    if (!isKit(target)) { if (ls(target).length) p.stop.push(`${target} exists and is not a kit folder; choose another with --dir`); }
    else {
      const why = unsafe(target), branch = git(target, 'rev-parse', '--abbrev-ref', 'HEAD').out;
      if (why) p.stop.push(`${target}: ${why}`);
      else if (branch !== 'main') p.stop.push(`${target} is on '${branch}', not 'main'`);
    }
  }
  return p;
}

function show(p, target) {
  const out = [];
  if (p.blocks) out.push("the kit's rules and instructions in CLAUDE.md");
  const n = Object.values(p.rules).flat().length;
  if (n) out.push(`${n} kit permission rule(s) in settings.json`);
  if (p.hooks.length) out.push(`${p.hooks.length} kit hook(s) in settings.json`);
  if (p.statusline) out.push("the kit's status line setting");
  for (const [id] of p.plugins) out.push(`plugin ${id}, its marketplace and settings entries`);
  if (p.skills.length) out.push(`skills the kit installed (${p.skills.length}): ${p.skills.join(', ')}`);
  out.push(...p.jobs.map((j) => `old sync job ${j}`), ...p.files.map((f) => `file ${f}`));
  out.push(...p.clones.filter(([, why]) => !why).map(([c]) => `old kit folder ${c}`));
  if (p.cache.length) out.push(`cached plugin versions: ${p.cache.map((d) => path.basename(d)).join(', ')} (the installed one stays)`);
  console.log('\nWill remove (a copy is kept):');
  console.log(out.map((x) => `  - ${x}`).join('\n') || '  - nothing');
  const held = p.clones.filter(([, why]) => why);
  if (held.length) console.log(`\nWill leave alone, because work in it could be lost:\n${held.map(([c, why]) => `  - ${c}: ${why}`).join('\n')}`);
  console.log(`\nWill keep:\n${p.keep.map((x) => `  - ${x}`).join('\n') || '  - nothing of your own was found'}`);
  console.log(`\nWill install: Foreman in ${target}, with its rules, hooks, skills and developer tools`);
}

// A fresh clone next to the target, or the target fast-forwarded. Runs before anything is removed.
function fetchKit(target, repos) {
  if (isKit(target)) {
    for (const url of repos) if (git(target, 'fetch', '--quiet', url, 'main').code === 0) {
      const m = git(target, 'merge', '--ff-only', '--quiet', 'FETCH_HEAD');
      return m.code === 0 ? null : `cannot update ${target}: ${m.err.split('\n')[0] || 'not a fast-forward'}`;
    }
    return "cannot reach the kit's git server";
  }
  const tmp = `${target}.new`;
  if (exists(tmp)) return `${tmp} is left from an earlier run; delete it and try again`;
  fs.mkdirSync(path.dirname(target), { recursive: true });
  for (const url of repos) {
    if (run('git', ['clone', '--quiet', '--branch', 'main', url, tmp], { timeout: 900000 }).code === 0 && isKit(tmp)) {
      if (exists(target)) fs.rmdirSync(target); // plan() made sure that it is empty
      fs.renameSync(tmp, target);
      return null;
    }
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  return 'cannot download the kit (check your network and your git login)';
}

const ask = (q) => new Promise((res) => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  let done = false;
  rl.question(q, (a) => { done = true; rl.close(); res(a); });
  rl.on('close', () => { if (!done) res(''); });
});

if (Number(process.versions.node.split('.')[0]) < 20) stop(`STOP: Node ${process.versions.node} is too old; install Node 20 or newer: https://nodejs.org`);
if (run('git', ['--version']).code !== 0) stop('STOP: install git first, then run this again: https://git-scm.com/downloads');
const target = real(path.resolve((val('--dir') || path.join(HOME, 'mithtech-kit')).replace(/^~(?=$|[\\/])/, os.homedir())));
const repos = val('--repo') ? [val('--repo')] : REPOS;
const p = plan(target);
show(p, target);
if (p.stop.length) stop(`\nSTOP, nothing was changed:\n${p.stop.map((x) => `  - ${x}`).join('\n')}`);
if (!args.includes('--apply')) {
  console.log('\nNothing was changed. To do it: node kit/scripts/clean-install.mjs --apply');
  process.exit(0);
}
if ((await ask('\nDo this now? Type yes: ')).trim().toLowerCase() !== 'yes') stop('Nothing was changed.');

console.log('\nGetting the current kit ...');
const err = fetchKit(target, repos);
if (err) stop(`STOP: ${err}. Your current setup was not changed.`);

const old = at('foreman-old', new Date().toISOString().replace(/\D/g, '').replace(/^(\d{8})(\d{6}).*/, '$1-$2'));
fs.mkdirSync(old, { recursive: true });
const copies = ['CLAUDE.md', 'settings.json', ...NAMES.map((n) => `${n}.local.json`)].filter((f) => exists(at(f)));
for (const f of copies) fs.copyFileSync(at(f), path.join(old, f));
console.log(`Copies are in ${old}`);

const moved = [];
const take = (from, to) => { move(from, to); moved.push([from, to]); };
for (const j of p.jobs) {
  const plist = path.join(HOME, 'Library', 'LaunchAgents', `${j}.plist`);
  run('launchctl', ['bootout', `gui/${process.getuid()}/${j}`]);
  take(plist, path.join(old, `${j}.plist`));
}
for (const f of p.files) take(at(f), path.join(old, f));
for (const n of p.skills) take(at('skills', n), path.join(old, 'skills', n));

if (p.blocks) fs.writeFileSync(at('CLAUDE.md'), p.md ? `${p.md}\n` : '');
for (const [id, mkt] of p.plugins) {
  run('claude', ['plugin', 'uninstall', id, '--scope', 'user', '-y'], { timeout: 120000 });
  run('claude', ['plugin', 'marketplace', 'remove', mkt], { timeout: 120000 });
}
const s = json(at('settings.json')); // the plugin commands write this file too
const before = JSON.stringify(s);
for (const [k, rules] of Object.entries(p.rules)) if (rules.length && s.permissions?.[k]) s.permissions[k] = s.permissions[k].filter((r) => !rules.includes(r));
if (p.statusline) delete s.statusLine;
const gone = new Set(p.hooks.map((h) => h.command));
for (const [event, groups] of Object.entries(gone.size ? s.hooks || {} : {})) {
  s.hooks[event] = groups.map((g) => ({ ...g, hooks: (g.hooks || []).filter((h) => !gone.has(h.command)) })).filter((g) => g.hooks.length);
  if (!s.hooks[event].length) delete s.hooks[event];
}
for (const [id, mkt] of p.plugins) { delete s.enabledPlugins?.[id]; delete s.extraKnownMarketplaces?.[mkt]; }
if (JSON.stringify(s) !== before) fs.writeFileSync(at('settings.json'), `${JSON.stringify(s, null, 2)}\n`);

console.log('Installing. The first time can take several minutes ...');
const inst = spawnSync(process.execPath, [path.join(target, 'kit', 'install.mjs'), ...(args.includes('--no-tools') ? ['--no-tools'] : [])], { stdio: 'inherit' });
if (inst.status !== 0) {
  for (const f of copies) fs.copyFileSync(path.join(old, f), at(f));
  for (const [from, to] of moved.reverse()) if (!exists(from)) move(to, from);
  stop(`\nThe install failed. CLAUDE.md, settings.json and the skills are back as they were; the old kit folders were not moved.\nRun it again to finish. Copies: ${old}`);
}

// old folders go last: until here, the old setup could still be restored
for (const [c, why] of p.clones) {
  if (why) continue;
  const pending = path.join(c, 'inbox', 'pending'); // lessons that were not sent yet
  for (const f of ls(pending).filter((x) => x.endsWith('.json'))) {
    fs.mkdirSync(path.join(target, 'inbox', 'pending'), { recursive: true });
    fs.copyFileSync(path.join(pending, f), path.join(target, 'inbox', 'pending', f));
  }
  try { move(c, path.join(old, path.basename(c))); console.log(`moved ${c}`); } catch (e) { console.log(`could not move ${c}: ${e.message}`); }
}
const now = readText(path.join(target, 'kit', 'VERSION')).trim();
const rest = p.cache.filter((d) => exists(d) && !(d.startsWith(at('plugins', 'cache', 'foreman')) && path.basename(d) === now));
if (rest.length && claudeRunning()) console.log('Old plugin versions stay for now: Claude Code is open and may use them. Close it and run this again to remove them.');
else for (const d of rest) { fs.rmSync(d, { recursive: true, force: true }); console.log(`removed plugin version ${path.basename(d)}`); }
console.log(`\nDone: Foreman ${now}. Restart Claude Code.`);
