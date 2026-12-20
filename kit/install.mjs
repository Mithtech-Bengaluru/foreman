#!/usr/bin/env node
// Foreman installer. Zero tokens, about a minute, safe to re-run.
//   node kit/install.mjs                install or repair
//   node kit/install.mjs --update       after a pull (also run by the self-updater)
//   node kit/install.mjs --doctor [--probe-models]   checks and fixes new conflicts
//   node kit/install.mjs --uninstall    remove the kit and restore backups
//   node kit/install.mjs --rollback     go back to the previous release tag and re-install it
//   node kit/install.mjs --update-projects [--dry-run] [--adopt <CLAUDE.md>]   refresh the kit block in project CLAUDE.md files
//   Every run also syncs skills with the master list (kit/registry/skills.json on main).
//   node kit/install.mjs --cloud        cloud session setup script (claude.ai/code): plugin, settings, rules, skills; no machine setup
//   node kit/install.mjs --from-app [--detect] [--update]   run by the desktop app: never asks, prints `@kit {json}` lines.
//                                       Uses an existing kit git clone, else its own copy in ~/.foreman/kit (ADR-001)
//   node kit/install.mjs --from-app --clean [--apply]   the app's "remove the old kit and install": clean-install.mjs, list first
// Options: --no-tools (skip the developer tools), --no-shortcut (no Foreman shortcut), --coding-root <dir>, --machine <name>, --shared-root <dir|auto>, --quiet, --dry-run
//   --shared-root <dir|auto>: the folder shared between this person's computers (repo secrets live there)
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {
  KIT, REPO, HOME, CLAUDE_DIR, LOCAL_CFG, MANIFEST, IS_WIN, readJSON, writeJSON, readText, exists,
  backup, recordCreated, run, git, localConfig, saveLocalConfig, kitVersion, semverCmp, today,
} from './lib/common.mjs';
import { scanConflicts } from './lib/conflicts.mjs';
import { inventory, problems } from './lib/inventory.mjs';
import { checkRouting } from './lib/route.mjs';
import * as LS from './lib/git.mjs';
import { helperList } from './scripts/gh-credential.mjs';
import { makeShortcut, removeShortcut } from './lib/shortcut.mjs';
import { migrate, unmigrate } from './lib/migrate.mjs';
import { codingRoots, scan, pickFolders, ignoreFolders, expand } from './lib/folders.mjs';

const args = process.argv.slice(2);
const has = (k) => args.includes(k);
const val = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
// --coding-root may be given once per folder
const allRoots = () => args.filter((a, i) => args[i - 1] === '--coding-root').map(expand);
const quiet = has('--quiet'), dry = has('--dry-run');
// a cloud session (claude.ai/code) is a fresh sandbox: no git aliases, credential helpers, developer tools or shortcut
const cloud = has('--cloud') || process.env.CLAUDE_CODE_REMOTE === 'true';
const say = (...m) => { if (!quiet) console.log(...m); };
const SETTINGS = path.join(CLAUDE_DIR, 'settings.json');
const GLOBAL_MD = path.join(CLAUDE_DIR, 'CLAUDE.md');
const MKT = 'foreman', PLUGIN = 'foreman@foreman';
const KS = '<!-- foreman:start -->', KE = '<!-- foreman:end -->';
const kitPathFwd = REPO.replace(/\\/g, '/');

function claude(...a) { return run('claude', a, { timeout: 120000 }); }

// ---------- local config ----------
function ensureLocalConfig() {
  const cfg = localConfig();
  // 2.6.0 changed two defaults that older installs wrote into the file; a value the user chose stays
  if (!cfg.defaults && cfg.minFreeGB === 60) delete cfg.minFreeGB;
  if (!cfg.defaults && cfg.maxParallel === 0) delete cfg.maxParallel;
  const given = allRoots(), had = codingRoots(cfg);
  const roots = given.length ? given : had.length ? had : [path.dirname(REPO)], codingRoot = roots[0];
  const next = {
    _doc: 'Per-machine kit config. Never committed. Holds machine-specific names (dev sites, customer apps, production patterns).',
    codingRoot, codingRoots: roots, machine: val('--machine') || cfg.machine || os.hostname().split('.')[0].replace(/[^\w.-]/g, '-'),
    maxParallel: cfg.maxParallel ?? 3, heavySlots: cfg.heavySlots ?? 2, minFreeGB: cfg.minFreeGB ?? 30, leanWorkers: cfg.leanWorkers ?? true, modelRemap: cfg.modelRemap || {}, models: cfg.models || {},
    defaults: '2.6.0', kitPath: REPO, os: process.platform, claudeDir: CLAUDE_DIR,
    devSites: cfg.devSites || [], devNamespaces: cfg.devNamespaces || [], localDatabases: cfg.localDatabases || [], customerApps: cfg.customerApps || {}, prodPatterns: cfg.prodPatterns || [],
    ownGitOwners: cfg.ownGitOwners || [], privateNames: cfg.privateNames || [], projects: cfg.projects || [],
    benchPath: cfg.benchPath || null, allowFable: cfg.allowFable ?? false,
    // --shared-root auto (or no value ever set): use <Syncthing "default" folder>/0000.codesync
    sharedRoot: val('--shared-root') === 'auto' ? undefined : val('--shared-root') || cfg.sharedRoot || undefined,
    ...pick(cfg, ['worktreeRoot', 'lastModelProbe', 'protectedSites', 'allowUnsignedUpdates', 'skillsFromMain', 'tools', 'toolsExclude', 'autoScan', 'lastScan', 'ignoredFolders', 'pins', 'hiddenProjects', 'health', 'minimax']),
  };
  // the app passes --auto-scan when the user chose folders from a scan: later scans add new projects by themselves
  if (has('--auto-scan')) { next.autoScan = true; next.lastScan = new Date().toISOString(); }
  // --ignore-folder: found by a scan and not ticked
  const not = args.filter((a, i) => args[i - 1] === '--ignore-folder').map(expand);
  if (not.length) next.ignoredFolders = [...new Set([...(next.ignoredFolders || []), ...not])];
  if (!dry) { if (!exists(LOCAL_CFG)) recordCreated(LOCAL_CFG); saveLocalConfig(next); }
  return next;
}
const pick = (o, ks) => Object.fromEntries(ks.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));

// ---------- plugin ----------
// Version Claude Code has cached for the kit plugin (null when not installed).
const pluginVersion = () => readJSON(path.join(CLAUDE_DIR, 'plugins', 'installed_plugins.json'), {}).plugins?.[PLUGIN]?.[0]?.version || null;
function installPlugin(update) {
  const known = readJSON(path.join(CLAUDE_DIR, 'plugins', 'known_marketplaces.json'), {});
  update = update || (pluginVersion() && pluginVersion() !== kitVersion()); // a stale cache needs an update, even on a plain run
  // a dry run calls no plugin command: each one writes settings.json and the plugin cache
  if (dry) return `plugin: ${!pluginVersion() ? 'would install' : update || !known[MKT] || !JSON.stringify(known[MKT]).replace(/\\\\/g, '/').includes(kitPathFwd) ? `would update ${pluginVersion()} -> ${kitVersion()}` : 'up to date'}`;
  let r;
  // a marketplace entry that points at another folder (an older kit clone) is replaced by this one
  const stale = known[MKT] && !JSON.stringify(known[MKT]).replace(/\\\\/g, '/').includes(kitPathFwd);
  if (stale && !dry) { claude('plugin', 'marketplace', 'remove', MKT); update = true; }
  if (!known[MKT] || stale) r = claude('plugin', 'marketplace', 'add', REPO, '--scope', 'user');
  else if (update) r = claude('plugin', 'marketplace', 'update', MKT);
  const list = claude('plugin', 'list').out;
  if (!list.includes(PLUGIN)) r = claude('plugin', 'install', PLUGIN, '--scope', 'user', '-y');
  else if (update) r = claude('plugin', 'update', PLUGIN);
  const ok = claude('plugin', 'list').out.includes(PLUGIN);
  if (!ok) {
    // fallback: register through settings (supported keys); Claude Code installs it on next start
    const s = readJSON(SETTINGS, {});
    s.extraKnownMarketplaces = { ...(s.extraKnownMarketplaces || {}), [MKT]: { source: { source: 'directory', path: REPO } } };
    s.enabledPlugins = { ...(s.enabledPlugins || {}), [PLUGIN]: true };
    if (!dry) { backup(SETTINGS); writeJSON(SETTINGS, s); }
    return `plugin registered in settings (CLI said: ${(r?.err || r?.out || '').split('\n')[0] || 'n/a'})`;
  }
  return 'plugin installed';
}

// ---------- the hook command (ADR-003) ----------
// hooks.json runs <claude dir>/foreman/bin/foreman-hook, and the Node hook when that file is missing or cannot
// start. Providers, best first: the desktop app's binary, a cargo build of app/crates/hook, a shim that runs Node.
const HOOK_DIR = path.join(CLAUDE_DIR, 'foreman', 'bin');
const EXE = IS_WIN ? 'foreman-hook.exe' : 'foreman-hook';
// a binary counts only when it starts and was built from this kit's hook sources
const hookFits = (bin) => exists(bin) && spawnSync(bin, ['--check', KIT], { timeout: 20000 }).status === 0;
function appHooks() {
  if (process.env.FOREMAN_APP_HOOK) return [process.env.FOREMAN_APP_HOOK];
  if (process.env.FOREMAN_NO_BACKGROUND) return []; // the tests: never this computer's own app
  const places = process.platform === 'darwin' ? ['/Applications', path.join(HOME, 'Applications')].map((d) => path.join(d, 'Foreman.app', 'Contents', 'MacOS'))
    : IS_WIN ? [path.join(process.env.LOCALAPPDATA || path.join(HOME, 'AppData', 'Local'), 'Foreman')] : ['/usr/bin'];
  return [path.dirname(process.execPath), ...places].map((d) => path.join(d, EXE)); // the app runs this with its own Node
}
function cargoHook() {
  if (cloud || has('--no-tools') || (process.env.FOREMAN_NO_BACKGROUND && !process.env.FOREMAN_HOOK_BUILD)) return null;
  const manifest = path.join(REPO, 'app', 'Cargo.toml'), target = path.join(REPO, 'app', 'target');
  if (!exists(manifest) || run('cargo', ['--version']).code !== 0) return null;
  if (!quiet && !has('--from-app')) console.log('Building foreman-hook. The first time can take a few minutes.');
  const r = run('cargo', ['build', '--release', '-p', 'hook', '--manifest-path', manifest, '--target-dir', target], { timeout: 900000 });
  return r.code === 0 ? path.join(target, 'release', EXE) : null;
}
// written beside, then renamed: a running hook keeps its own file, and a half-written one is never run
function put(name, write) {
  const to = path.join(HOOK_DIR, name), next = `${to}.new`;
  fs.mkdirSync(HOOK_DIR, { recursive: true });
  write(next);
  fs.chmodSync(next, 0o755);
  fs.renameSync(next, to);
}
function hookCommand() {
  if (dry) return 'hooks: dry run';
  try {
    let from = appHooks().find(hookFits), how = 'the desktop app\'s binary';
    if (!from) { const built = cargoHook(); if (built && hookFits(built)) { from = built; how = 'built here with cargo'; } }
    if (from) {
      put(EXE, (f) => fs.copyFileSync(from, f));
      if (IS_WIN) fs.rmSync(path.join(HOOK_DIR, 'foreman-hook'), { force: true }); // a shim would win over the .exe in Git Bash
      return `hooks: foreman-hook, ${how}`;
    }
    // no binary: the command runs the Node hook of the plugin that calls it
    const sq = (s) => `'${s.replaceAll("'", "'\\''")}'`;
    if (IS_WIN) fs.rmSync(path.join(HOOK_DIR, EXE), { force: true });
    // one sh script on every system: hooks.json is a bash command (Git Bash on Windows)
    put('foreman-hook', (f) => fs.writeFileSync(f, `#!/bin/sh\nk=$CLAUDE_PLUGIN_ROOT\n[ -n "$k" ] || k=${sq(KIT.replace(/\\/g, '/'))}\nexec node "$k/hooks/$1.mjs"\n`));
    return 'hooks: Node (shim); foreman-hook needs the desktop app or Rust';
  } catch (e) {
    // hooks.json still runs the Node hooks, or the binary from before
    return `hooks: foreman-hook not installed (${e.message.split('\n')[0]}); the Node hooks run`;
  }
}

// ---------- settings ----------
function mergeSettings() {
  const kitS = JSON.parse(readText(path.join(KIT, 'settings.kit.json')).replaceAll('{{KIT}}', `${kitPathFwd}/kit`));
  const s = readJSON(SETTINGS, {});
  const m = readJSON(MANIFEST, { backups: [], created: [] });
  m.added = m.added || { allow: [], deny: [], ask: [] };
  s.permissions = s.permissions || {};
  let added = 0, removed = 0;
  for (const k of ['allow', 'deny', 'ask']) {
    const cur = new Set(s.permissions[k] || []);
    // rules an older kit version added and this version dropped
    for (const r of [...m.added[k]]) if (!kitS[k].includes(r)) { if (cur.delete(r)) removed++; m.added[k] = m.added[k].filter((x) => x !== r); }
    for (const r of kitS[k]) if (!cur.has(r)) { cur.add(r); added++; if (!m.added[k].includes(r)) m.added[k].push(r); }
    s.permissions[k] = [...cur];
  }
  added += removed;
  let statusNote = 'statusline kept';
  if (!s.statusLine) { s.statusLine = { type: 'command', command: `node "${kitPathFwd}/kit/scripts/statusline.mjs"`, padding: 0 }; m.statusLine = true; statusNote = 'statusline added'; }
  if (added || m.statusLine) {
    if (!dry) { backup(SETTINGS); writeJSON(SETTINGS, s); writeJSON(MANIFEST, m); }
  }
  return `${added - removed} permission rule(s) added, ${removed} outdated kit rule(s) removed; ${statusNote}`;
}

// ---------- global CLAUDE.md ----------
function writeGlobalMd() {
  // Paths differ per computer: <coding root> becomes this computer's coding root when it is set.
  const root = localConfig().codingRoot;
  let tpl = readText(path.join(KIT, 'templates', 'global-CLAUDE.md')).replaceAll('{{KIT}}', `${kitPathFwd}/kit`).replaceAll('{{VERSION}}', kitVersion());
  if (root) tpl = tpl.replaceAll('<coding root>', root.replaceAll('\\', '/'));
  const lines = tpl.trim().split('\n').length;
  if (lines > 58) throw new Error(`global CLAUDE.md template has ${lines} lines (limit 60)`);
  const block = `${KS}\n${tpl.trim()}\n${KE}`;
  const cur = readText(GLOBAL_MD);
  let next;
  if (cur.includes(KS) && cur.includes(KE)) next = cur.slice(0, cur.indexOf(KS)) + block + cur.slice(cur.indexOf(KE) + KE.length);
  else next = (cur.trim() ? cur.trimEnd() + '\n\n' : '') + block + '\n';
  if (next === cur) return 'global CLAUDE.md up to date';
  if (!dry) { if (cur) backup(GLOBAL_MD); else recordCreated(GLOBAL_MD); fs.writeFileSync(GLOBAL_MD, next); }
  return cur ? 'global CLAUDE.md updated' : 'global CLAUDE.md created';
}

// ---------- project CLAUDE.md files (from kit/templates/CLAUDE.<stack>.md) ----------
// The kit owns only the block between PS... and KE. Marked files and {{KIT_BLOCK}} placeholders update
// automatically; an old unmarked template file changes only with --adopt <its path> (one per yes).
const PS = '<!-- foreman:project';
const OLD_KIT_LINES = [/^- Follow (the )?(Mithtech kit|Foreman) rules \(global CLAUDE\.md\) and the [\w-]+ skill\.?\s*$/, /^Vendored paths are listed in `\.claude\/vendored\.txt`;.*$/, /^Current state and history: \[HANDOFF\.md\]\(HANDOFF\.md\)\.?\s*$/];
function projectBlock(skill) {
  return [`${PS} skill=${skill} v=${kitVersion()} -->`, '## Kit',
    `- Follow the Foreman rules (global CLAUDE.md) and the ${skill} skill.`,
    '- Vendored paths are listed in `.claude/vendored.txt`; the kit guard blocks edits there (rule E09).',
    '- Production deploys and production data changes need explicit approval (rule E08).', KE].join('\n');
}
const skillOf = (text) => (text.match(/skill=([\w-]+)/) || text.match(/and the ([\w-]+) skill/) || [, 'other-stack'])[1];
function refreshProjectMd(text, { adopt = false } = {}) {
  text = text.replace(/<!-- mithtech-kit:(project|end)/g, '<!-- foreman:$1'); // blocks written before the rename
  const i = text.indexOf(PS), j = i >= 0 ? text.indexOf(KE, i) : -1;
  if (i >= 0 && j > i) { const next = text.slice(0, i) + projectBlock(skillOf(text.slice(i, j))) + text.slice(j + KE.length); return { kind: 'marked', next }; }
  if (text.includes('{{KIT_BLOCK}}')) return { kind: 'placeholder', next: text.replace('{{KIT_BLOCK}}', projectBlock(skillOf(text))) };
  if (!/^## OWN vs VENDORED/m.test(text) || !/^## Gate/m.test(text)) return { kind: 'other', next: text };
  if (!adopt) return { kind: 'old', next: text };
  const kept = text.split('\n').filter((l) => !OLD_KIT_LINES.some((re) => re.test(l))).join('\n').trimEnd();
  return { kind: 'old', next: `${kept}\n\n${projectBlock(skillOf(text))}\n` };
}
function projectMds(root) {
  const skip = new Set();
  const files = new Set();
  for (const rel of LS.findRepos(root)) if (!skip.has(rel)) for (const f of ['CLAUDE.md', '.claude/CLAUDE.md']) { const p = path.join(root, rel, f); if (exists(p)) files.add(p); }
  try { for (const d of fs.readdirSync(root)) { const p = path.join(root, d, 'CLAUDE.md'); if (exists(p) && !skip.has(d)) files.add(p); } } catch {}
  return [...files].sort();
}
// Never touch work in progress: uncommitted edits to the file, or a merge/rebase.
function busyWhy(f) {
  const info = LS.repoInfo(path.dirname(f));
  if (!info) return null;
  const st = git(info.dir, 'status', '--porcelain', '--', path.relative(fs.realpathSync(info.dir), fs.realpathSync(f))).out;
  if (st && !st.startsWith('??')) return 'uncommitted edits';
  const b = LS.busy(info.gitDir);
  if (b) return `git ${b}`;
  return null;
}
const rel = (from, to) => path.relative(from, to).split(path.sep).join('/');
function updateProjects() {
  const roots = (allRoots().length ? allRoots() : codingRoots()).filter(exists);
  if (!roots.length) return ['FAIL coding folder not set or not mounted (--coding-root <dir>)'];
  const root = roots[0];
  const adopt = new Set(args.filter((a, k) => args[k - 1] === '--adopt').map((a) => path.resolve(a)));
  const n = { updated: [], current: 0, old: [], other: 0, busy: [] };
  for (const f of [...new Set(roots.flatMap(projectMds))]) {
    const why = busyWhy(f);
    if (why) { n.busy.push(`${rel(root, f)} (${why})`); continue; }
    const cur = readText(f);
    const r = refreshProjectMd(cur, { adopt: adopt.has(f) });
    if (r.kind === 'other') { n.other++; continue; }
    if (r.kind === 'old' && r.next === cur) { n.old.push(f); continue; }
    if (r.next === cur) { n.current++; continue; }
    if (!dry) { backup(f); fs.writeFileSync(f, r.next); }
    n.updated.push(rel(root, f));
  }
  const out = [`project CLAUDE.md: ${dry ? 'would update' : 'updated'} ${n.updated.length}, current ${n.current}, not kit-made ${n.other}, old template ${n.old.length}, busy ${n.busy.length}`];
  for (const f of n.busy) out.push(`  busy, try later: ${f}`);
  for (const f of n.updated) out.push(`  ${dry ? 'would update' : 'updated'} ${f}`);
  for (const f of n.old) out.push(`  old template, needs a yes: node ${kitPathFwd}/kit/install.mjs --update-projects --adopt ${f}`);
  return out;
}

// ---------- conflicts ----------
function conflicts() {
  const ch = scanConflicts(localConfig());
  const out = [`conflicts: ${ch.length} found (report only; fix them in Foreman, Instructions)`];
  // the same count Foreman shows: every kind of problem, not only conflicts
  try { const P = problems(inventory()), n = {}; for (const x of P) n[x.kind] = (n[x.kind] || 0) + 1; out.unshift(`instructions: ${P.length} problems${P.length ? ` (${Object.entries(n).map(([k, v]) => `${k} ${v}`).join(', ')}); see Foreman, Instructions` : ''}`); } catch { /* report only */ }
  for (const c of ch.slice(0, 4)) out.push(`  ${c.scope} ${path.basename(path.dirname(c.file)) === 'memory' ? path.basename(path.dirname(path.dirname(c.file))) + '/' : ''}${path.basename(c.file)}: "${c.old.slice(0, 70)}" -> ${c.new.slice(0, 50)}`);
  return out.slice(0, 6);
}

// ---------- skills (master list on main -> this computer) ----------
function skillSync() {
  if (dry) return 'skills: dry run, not synced';
  const r = run(process.execPath, [path.join(KIT, 'scripts', 'skills.mjs'), 'sync'], { timeout: 300000 });
  return r.code === 0 ? (r.out || 'skills: in sync') : `skills: sync problem: ${(r.err || r.out).split('\n')[0]}. Retry: node kit/scripts/skills.mjs sync`;
}

// ---------- machine setup: git ship alias, GitHub credentials, shared paths; removes older kits' jobs ----------
const LS_AGENT = 'in.mithtech.livesync', OLD_AGENT = 'in.mithtech.stignore';
const plistPath = (label) => path.join(HOME, 'Library', 'LaunchAgents', `${label}.plist`);
const SHIP = path.join(KIT, 'scripts', 'ship.mjs').replace(/\\/g, '/');
const GH_CRED = path.join(KIT, 'scripts', 'gh-credential.mjs').replace(/\\/g, '/');
const shipAlias = () => `!node "${SHIP}"`;
const launchctl = (...a) => run('launchctl', a);
function unloadAgent(label) {
  if (!exists(plistPath(label))) return false;
  launchctl('bootout', `gui/${process.getuid()}/${label}`);
  fs.rmSync(plistPath(label), { force: true });
  return true;
}
function machineSetup(cfg) {
  if (dry) return 'machine setup: dry run';
  const notes = [];
  // leftovers of older kits: the live sync job and its files (removed in v2), the v1.3.0 Syncthing ignore job and Git Town flow
  if (process.platform === 'darwin') for (const a of [LS_AGENT, OLD_AGENT]) if (unloadAgent(a)) notes.push(`removed the old job ${a}`);
  for (const n of ['mithtech-livesync.state.json', 'mithtech-livesync.log', 'mithtech-livesync.err.log']) if (exists(path.join(CLAUDE_DIR, n))) { fs.rmSync(path.join(CLAUDE_DIR, n), { force: true }); notes.push(`removed ${n}`); }
  for (const a of ['start', 'sync', 'flow-setup']) if (/flow\.mjs/.test(run('git', ['config', '--global', `alias.${a}`]).out)) run('git', ['config', '--global', '--unset', `alias.${a}`]);
  if (cfg.devicePrefix && run('git', ['config', '--global', 'git-town.branch-prefix']).out === `${cfg.devicePrefix}/`) run('git', ['config', '--global', '--unset', 'git-town.branch-prefix']);
  run('git', ['config', '--global', 'alias.ship', shipAlias()]);
  notes.push('git ship alias');
  // github.com credentials by repo owner (scripts/gh-credential.mjs): git reaches every account's private repos
  if (run('gh', ['--version']).code === 0) {
    const key = 'credential.https://github.com.helper', want = `!node "${GH_CRED}"`;
    const have = run('git', ['config', '--global', '--get-all', key]).out.split('\n');
    const list = helperList(have, want);
    if (have.join('\n') !== list.join('\n')) {
      run('git', ['config', '--global', '--unset-all', key]);
      for (const h of list) run('git', ['config', '--global', '--add', key, h]);
      notes.push('GitHub credentials by repo owner');
    }
    run('git', ['config', '--global', 'credential.https://github.com.useHttpPath', 'true']);
  }
  // CODING_ROOT / SHARED_ROOT for sessions and scripts (paths differ per computer)
  const s = readJSON(SETTINGS, {});
  const env = { ...(s.env || {}) };
  if (cfg.codingRoot) env.CODING_ROOT = cfg.codingRoot;
  const sharedRoot = LS.sharedRoot(cfg, HOME);
  if (sharedRoot) env.SHARED_ROOT = sharedRoot; else delete env.SHARED_ROOT;
  if (JSON.stringify(env) !== JSON.stringify(s.env || {})) { backup(SETTINGS); writeJSON(SETTINGS, { ...s, env }); notes.push('CODING_ROOT in settings'); }
  return `machine setup: ${notes.join('; ') || 'nothing to change'}`;
}
function machineDoctor() {
  const out = [];
  const ok = (b, m) => out.push(`${b ? 'ok  ' : 'FAIL'} ${m}`);
  ok(run('git', ['config', '--global', 'alias.ship']).out === shipAlias(), 'git ship alias points at this kit');
  const old = [LS_AGENT, OLD_AGENT].filter((a) => exists(plistPath(a)));
  ok(!old.length, old.length ? `old kit job still installed (${old.join(', ')}); run node kit/install.mjs` : 'no old kit jobs');
  return out;
}

// ---------- doctor ----------
function doctor() {
  const cfg = localConfig();
  const out = [];
  const ok = (b, m) => out.push(`${b ? 'ok  ' : 'FAIL'} ${m}`);
  // version vs GitHub
  const tags = git(REPO, 'ls-remote', '--tags', '--refs', 'origin', 'v*').out.split('\n').map((l) => l.split('refs/tags/')[1]).filter((t) => /^v\d+\.\d+\.\d+$/.test(t || '')).sort(semverCmp);
  const newest = tags.at(-1);
  ok(!newest || semverCmp(newest, 'v' + kitVersion()) <= 0, `kit v${kitVersion()}; newest release on GitHub: ${newest || 'none yet'}`);
  // hooks fire on sample input
  // a computer without Rust has no foreman-hook to compare; the repo's gate does not allow that
  const tests = run(process.execPath, [path.join(KIT, 'tests', 'run.mjs'), '--quiet'], { env: { ...process.env, FOREMAN_PARITY: 'optional' }, timeout: 900000 }); // the suite takes minutes on a busy computer
  ok(tests.code === 0, `hook and script tests: ${tests.out.split('\n').pop() || tests.err.split('\n').pop() || 'no result (timed out after 15 minutes)'}`);
  // skills match the master list
  const sk = run(process.execPath, [path.join(KIT, 'scripts', 'skills.mjs'), 'sync', '--dry-run']);
  ok(sk.code === 0 && /in sync/.test(sk.out), `skills ${sk.code === 0 && /in sync/.test(sk.out) ? 'match the master list' : `differ from master: ${sk.out || sk.err}; run node kit/scripts/skills.mjs sync`}`);
  // plugin loaded
  const list = claude('plugin', 'list');
  const loaded = list.out.includes(PLUGIN);
  ok(loaded, `plugin ${PLUGIN} ${loaded ? 'installed' : 'not listed by `claude plugin list`'}`);
  const pv = pluginVersion();
  ok(!loaded || pv === kitVersion(), `plugin cache v${pv || '?'} matches kit v${kitVersion()}${pv === kitVersion() ? '' : ': run node kit/install.mjs --update'}`);
  // the CLI must be logged in for worker sessions (claude -p); the desktop app's login does not carry over
  const auth = run('claude', ['auth', 'status']);
  let authJ = {}; try { authJ = JSON.parse(auth.out); } catch {}
  ok(authJ.loggedIn === true, `claude CLI login: ${authJ.loggedIn ? authJ.authMethod || 'yes' : 'not logged in; run "claude auth login" in a terminal (workers and model checks need it)'}`);
  // models and effort
  const stale = !cfg.lastModelProbe || Date.now() - Date.parse(cfg.lastModelProbe) > 7 * 864e5;
  if ((has('--probe-models') || stale) && authJ.loggedIn) {
    const routing = readJSON(path.join(KIT, 'routing.json'));
    const models = {};
    for (const m of Object.keys(routing.models)) {
      const r = run('claude', ['-p', 'Reply with OK only.', '--model', m, '--max-turns', '1', '--output-format', 'json'], { timeout: 90000 }); // no --bare: it skips the claude.ai (OAuth) login
      let j = {}; try { j = JSON.parse(r.out); } catch {}
      models[m] = r.code === 0 && !j.is_error;
    }
    const remap = {};
    const order = ['fable', 'opus', 'sonnet', 'haiku'];
    for (const m of order) if (!models[m]) remap[m] = order.slice(order.indexOf(m) + 1).find((x) => models[x]) || 'sonnet';
    if (!cfg.allowFable) remap.fable = remap.fable || (models.opus ? 'opus' : remap.opus);
    cfg.models = Object.fromEntries(Object.entries(models).map(([m, b]) => [m, b ? routing.effortLevels : []]));
    cfg.modelRemap = remap; cfg.lastModelProbe = new Date().toISOString();
    if (!dry) saveLocalConfig(cfg);
  }
  const avail = Object.entries(cfg.models || {}).filter(([, e]) => e.length).map(([m]) => m);
  ok(avail.length > 0, `models: ${avail.join(', ') || 'none probed'}; effort low..max; remap ${JSON.stringify(cfg.modelRemap || {})}`);
  const routeBad = checkRouting(readJSON(path.join(KIT, 'routing.json'), {}), cfg);
  ok(routeBad.length === 0, routeBad.length ? `routing.json: ${routeBad.join('; ')}` : 'routing.json: every route, floor, ladder step and agent has a known model and effort');
  // gh login and git identity
  const gh = run('gh', ['auth', 'status']);
  const ghUser = (gh.out + gh.err).match(/account (\S+)[^\n]*\n[^\n]*\n\s*- Active account: true/)?.[1] || (gh.out + gh.err).match(/account (\S+)/)?.[1];
  const slug = git(REPO, 'remote', 'get-url', 'origin').out.replace(/^https:\/\/github.com\/|^git@github.com:|\.git$/g, '');
  const push = gh.code === 0 ? run('gh', ['api', `repos/${slug}`, '--jq', '.permissions.push']).out : '';
  ok(gh.code === 0, `gh login: ${gh.code === 0 ? `${ghUser || 'yes'}; push access to ${slug}: ${push === 'true' ? 'yes' : 'no (lessons are saved locally until an account with access is active)'}` : 'not logged in (run gh auth login)'}`);
  const email = git(REPO, 'config', 'user.email').out, name = git(REPO, 'config', 'user.name').out;
  ok(!!name && /users\.noreply\.github\.com$/.test(email), `git identity: ${name || '(no name)'} <${email ? email.replace(/^[^@]{0,3}[^@]*@/, (m) => m.slice(0, 3) + '...@') : 'none'}>${/noreply/.test(email) ? '' : ' (use your GitHub noreply email for kit commits)'}`);
  // rules in sync, JSON valid
  const rc = run(process.execPath, [path.join(KIT, 'scripts', 'rules.mjs'), '--check']);
  ok(rc.code === 0, `RULES.md and skill rule blocks ${rc.code === 0 ? 'in sync' : 'stale: ' + rc.err}`);
  ok(exists(GLOBAL_MD) && readText(GLOBAL_MD).includes(KS), 'global CLAUDE.md has the kit block');
  const hookBin = path.join(HOOK_DIR, EXE);
  ok(true, `hook command: ${hookFits(hookBin) ? 'foreman-hook' : 'the Node hooks (no foreman-hook built from these sources)'}`);
  // hooks.json is a bash command: without Git Bash, Claude Code on Windows could not run the guard
  if (IS_WIN) { const bash = [process.env.CLAUDE_CODE_GIT_BASH_PATH, path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Git', 'bin', 'bash.exe'), path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Git', 'bin', 'bash.exe')].some((p) => p && exists(p)); ok(bash, bash ? 'Git Bash found: the hooks can run' : 'Git Bash not found: the hooks cannot run. Install Git for Windows, or set CLAUDE_CODE_GIT_BASH_PATH'); }
  out.push(...machineDoctor());
  out.push(...conflicts());
  return out;
}

// ---------- uninstall ----------
function uninstall() {
  const m = readJSON(MANIFEST, { backups: [], created: [], added: { allow: [], deny: [], ask: [] } });
  claude('plugin', 'uninstall', PLUGIN, '--scope', 'user', '-y');
  claude('plugin', 'marketplace', 'remove', MKT);
  const s = readJSON(SETTINGS, {});
  backup(SETTINGS);
  for (const k of ['allow', 'deny', 'ask']) if (s.permissions?.[k]) s.permissions[k] = s.permissions[k].filter((r) => !(m.added?.[k] || []).includes(r));
  if (m.statusLine && /mithtech|statusline\.mjs/.test(s.statusLine?.command || '')) delete s.statusLine;
  if (s.enabledPlugins) delete s.enabledPlugins[PLUGIN];
  if (s.extraKnownMarketplaces) delete s.extraKnownMarketplaces[MKT];
  writeJSON(SETTINGS, s);
  const md = readText(GLOBAL_MD);
  if (md.includes(KS)) {
    const rest = (md.slice(0, md.indexOf(KS)) + md.slice(md.indexOf(KE) + KE.length)).trim();
    if (!rest && m.created.includes(GLOBAL_MD)) fs.rmSync(GLOBAL_MD); else fs.writeFileSync(GLOBAL_MD, rest + '\n');
  }
  if (exists(LOCAL_CFG)) fs.rmSync(LOCAL_CFG);
  for (const n of [EXE, 'foreman-hook']) fs.rmSync(path.join(HOOK_DIR, n), { force: true });
  if (!process.env.FOREMAN_NO_BACKGROUND) removeShortcut({ home: HOME });
  return [`kit removed: plugin, ${Object.values(m.added || {}).flat().length} permission rule(s), CLAUDE.md block. No older settings file is restored.`, 'Backups (*.bak-<date>) are kept. Restart Claude Code.'];
}

// ---------- rollback: the previous release tag, then its own installer ----------
function rollback() {
  const cur = `v${kitVersion()}`;
  const tags = git(REPO, 'tag', '--list', 'v*').out.split('\n').filter((t) => /^v\d+\.\d+\.\d+$/.test(t)).sort(semverCmp);
  const prev = tags.filter((t) => semverCmp(t, cur) < 0).at(-1);
  if (!prev) return [`FAIL no release tag older than ${cur} in ${REPO}`];
  if (git(REPO, 'status', '--porcelain', '--untracked-files=no').out) return [`FAIL ${REPO} has uncommitted changes; commit or stash them first`];
  if (dry) return [`rollback: would move ${cur} -> ${prev} and re-install`];
  if (semverCmp(prev, 'v3.0.0') < 0) unmigrate({ claude }); // a 2.x installer reads the old names
  const co = git(REPO, 'checkout', '--quiet', '--detach', prev);
  if (co.code !== 0) return [`FAIL checkout ${prev}: ${co.err.split('\n')[0]}`];
  const inst = run(process.execPath, [path.join(REPO, 'kit', 'install.mjs'), '--update', '--quiet'], { timeout: 120000 });
  return [inst.code === 0 ? `rolled back ${cur} -> ${prev}. Restart Claude Code. Return to the newest release with: node kit/scripts/update.mjs --apply` : `FAIL files are at ${prev}, but its installer failed: run node kit/install.mjs --update`];
}

// ---------- developer tools (kit/devtools.json), macOS and Windows ----------
// A failed tool never fails the kit install. Off: --no-tools, or tools: false in the local config. The tests set FOREMAN_NO_BACKGROUND.
function devTools() {
  if (dry) return 'developer tools: dry run';
  if (has('--no-tools') || process.env.FOREMAN_NO_BACKGROUND) return 'developer tools: not set up (--no-tools)';
  if (!quiet) console.log('Setting up developer tools. The first time can take several minutes.');
  const r = spawnSync(process.execPath, [path.join(KIT, 'scripts', 'devtools.mjs'), 'setup'], { encoding: 'utf8', stdio: ['ignore', 'pipe', quiet ? 'ignore' : 'inherit'], maxBuffer: 64 << 20 });
  return (r.stdout || '').split('\n').filter((l) => /^(FAILED|later|skipped|developer tools)/.test(l)).join('\n') || 'developer tools: did not run';
}

// ---------- a Foreman shortcut for people who do not use a terminal ----------
// Off: --no-shortcut, or shortcut: false in the local config. The tests set FOREMAN_NO_BACKGROUND.
function shortcut(cfg) {
  if (dry || has('--no-shortcut') || cfg.shortcut === false || process.env.FOREMAN_NO_BACKGROUND) return 'Foreman shortcut: not made';
  try { return `Foreman shortcut: ${makeShortcut({ home: HOME, kit: KIT })} (double-click it to open Foreman)`; } catch (e) { return `Foreman shortcut: not made (${e.message})`; }
}

// ---------- desktop app (app/, ADR-001) ----------
// The app runs this from its bundled kit. A git clone on this computer wins; else the bundle is copied to
// ~/.foreman/kit, which only the app writes. Progress goes out as `@kit {json}` lines.
const APP_KIT = path.join(HOME, '.foreman', 'kit');
const APP_FILES = ['kit', '.claude-plugin', 'RULES.md', 'CHANGELOG.md'];
const emit = (o) => console.log(`@kit ${JSON.stringify(o)}`);
// one folder can have two names (a linked home folder), and the running script's is the resolved one
const real = (p) => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };
const sameDir = (a, b) => real(a) === real(b);
const versionIn = (dir) => readText(path.join(dir, 'kit', 'VERSION')).trim();
function findClone() {
  for (const d of [localConfig().kitPath, path.join(HOME, 'foreman'), path.join(HOME, 'mithtech-kit')]) { // ~/mithtech-kit: the folder's name before 3.0.3
    if (d && !sameDir(d, APP_KIT) && exists(path.join(d, '.git')) && exists(path.join(d, 'kit', 'install.mjs'))) return path.resolve(d);
  }
  return null;
}
function detect() {
  const clone = findClone(), cfg = localConfig(), dir = clone || APP_KIT;
  const node = run('node', ['--version']);
  return {
    kitDir: dir, clone: !!clone, version: versionIn(dir) || null, bundledVersion: kitVersion(),
    codingRoots: codingRoots(cfg).length ? codingRoots(cfg) : [path.join(HOME, 'Coding')].filter(exists), node: node.code === 0 ? node.out : null,
    installed: !!versionIn(dir) && !!cfg.kitPath && sameDir(cfg.kitPath, dir),
  };
}
// Replace the app's own copy of the kit. The old one stays as kit.prev until the next update.
function copyKit() {
  if (sameDir(REPO, APP_KIT)) return;
  if (exists(path.join(APP_KIT, '.git'))) throw new Error(`${APP_KIT} is a git clone; the app does not replace it`);
  if (versionIn(APP_KIT) === kitVersion()) return;
  const next = `${APP_KIT}.new`, prev = `${APP_KIT}.prev`;
  fs.rmSync(next, { recursive: true, force: true });
  fs.mkdirSync(next, { recursive: true });
  for (const f of APP_FILES) if (exists(path.join(REPO, f))) fs.cpSync(path.join(REPO, f), path.join(next, f), { recursive: true });
  if (exists(APP_KIT)) { fs.rmSync(prev, { recursive: true, force: true }); fs.renameSync(APP_KIT, prev); }
  fs.renameSync(next, APP_KIT);
}
const firstLine = (s) => (String(s || '').split('\n').find((l) => l.trim()) || '').slice(0, 240);
function step(id, work, bad = () => false) {
  emit({ type: 'step', id, status: 'running' });
  try {
    const text = work();
    const failed = bad(text);
    emit({ type: 'step', id, status: failed ? 'failed' : 'done', detail: firstLine(text) });
    return !failed;
  } catch (e) { emit({ type: 'step', id, status: 'failed', detail: firstLine(e.message) }); return false; }
}
const accountLines = (dir) => {
  const shown = dir.startsWith(HOME + path.sep) ? `~/${path.relative(HOME, dir).split(path.sep).join('/')}` : dir.replace(/\\/g, '/');
  return ['Follow the Foreman rules in ~/.claude/CLAUDE.md (installed from mithtech/foreman).', `If they are missing, ask me to run: node ${shown}/kit/install.mjs`];
};
// Runs the kit folder's own installer, so the plugin points at that folder.
function handOver(dir) {
  const script = path.join(dir, 'kit', 'install.mjs'), pass = readText(script).includes('--from-app');
  if (pass) return spawnSync(process.execPath, [script, ...args.filter((a) => !['--clean', '--apply'].includes(a))], { stdio: 'inherit' }).status ?? 1;
  // an older clone: one step, its plain output
  // it knows one coding folder only: the first
  const keep = [...args.filter((a) => ['--update', '--no-tools'].includes(a)), ...(val('--coding-root') ? ['--coding-root', val('--coding-root')] : [])];
  const ok = step('install', () => {
    const r = run(process.execPath, [script, ...keep, '--no-shortcut'], { timeout: 1800000 });
    if (r.code !== 0) throw new Error(r.out.split('\n').find((l) => l.startsWith('FAIL')) || r.err || r.out);
    return `installed from ${dir}`;
  });
  if (ok) emit({ type: 'account', lines: accountLines(dir) });
  emit({ type: 'done', ok, kit: dir });
  return ok ? 0 : 1;
}
// The old kit goes and Foreman is cloned by clean-install.mjs (KA-14). Without --apply it only lists. The app's
// "Remove and install" button is the yes that the script asks for.
// why clean-install.mjs stopped: "STOP: <why>", or "STOP, nothing was changed:" and one "- <why>" per line
const stopReasons = (text) => {
  const lines = text.split('\n'), i = lines.findIndex((l) => /^STOP[,:]/.test(l));
  if (i < 0) return [];
  const list = lines.slice(i + 1).filter((l) => /^\s*- /.test(l)).map((l) => l.replace(/^\s*- /, ''));
  return list.length ? list : [lines[i].replace(/^STOP[,:]\s*/, '')];
};
function cleanOld() {
  const target = path.join(HOME, 'foreman');
  const a = [path.join(KIT, 'scripts', 'clean-install.mjs'), '--dir', target, ...(val('--repo') ? ['--repo', val('--repo')] : []), ...(has('--no-tools') ? ['--no-tools'] : [])];
  const go = (more, input) => spawnSync(process.execPath, [...a, ...more], { encoding: 'utf8', input, timeout: 1800000, maxBuffer: 64 << 20 });
  if (!has('--apply')) {
    const r = go([]);
    const text = `${r.stdout || ''}${r.stderr || ''}`.replace(/ To do it: node \S+ --apply/, '').trim(), ok = r.status === 0;
    // the reason is the last thing the script prints: the app shows it first
    emit({ type: 'clean-list', ok, stop: ok ? [] : stopReasons(text).length ? stopReasons(text) : [text.split('\n').at(-1)], text });
    return false;
  }
  return step('clean', () => {
    const r = go(['--apply'], 'yes\n');
    if (r.status !== 0) { console.log(`${r.stdout}${r.stderr}`); throw new Error(`${r.stderr}`.trim() || `${r.stdout}`.trim().split('\n').at(-1)); }
    return `Foreman is in ${target}`;
  });
}
function fromApp() {
  if (has('--detect')) { emit({ type: 'detect', ...detect() }); return 0; }
  if (has('--scan')) { emit({ type: 'scan', ...scan() }); return 0; }
  if (has('--pick')) { emit({ type: 'pick', folders: pickFolders() }); return 0; }
  if (has('--clean')) {
    const ok = cleanOld();
    if (!has('--apply')) return 0;
    if (!ok) { emit({ type: 'done', ok: false, kit: path.join(HOME, 'foreman') }); return 1; }
  }
  const clone = findClone(), dir = clone || APP_KIT;
  if (!clone && !sameDir(REPO, APP_KIT)) {
    if (!step('copy', () => { copyKit(); return `kit v${kitVersion()} in ${APP_KIT}`; })) { emit({ type: 'done', ok: false, kit: dir }); return 1; }
  }
  if (!sameDir(dir, REPO)) {
    // never twice: a second hand-over would mean the two folders only look different
    if (process.env.FOREMAN_FROM_APP_HANDOVER) { emit({ type: 'done', ok: false, kit: dir }); console.log(`FAIL the kit in ${dir} is not the one that runs`); return 1; }
    process.env.FOREMAN_FROM_APP_HANDOVER = '1';
    return handOver(dir);
  }
  if (!exists(CLAUDE_DIR)) fs.mkdirSync(CLAUDE_DIR, { recursive: true });
  let cfg;
  const results = [
    step('plugin', () => { cfg = ensureLocalConfig(); const text = installPlugin(has('--update')); return `${text}; ${hookCommand()}`; }),
    step('permissions', mergeSettings),
    step('rules', () => `${writeGlobalMd()}; ${machineSetup(cfg || localConfig())}`),
  ];
  // as on the command line, a failed skill sync or tool never fails the kit install
  step('skills', skillSync, (t) => /sync problem/.test(t));
  step('tools', devTools, (t) => /^FAILED/m.test(t));
  const ok = results.every(Boolean);
  if (ok) emit({ type: 'account', lines: accountLines(dir) });
  emit({ type: 'done', ok, kit: dir });
  return ok ? 0 : 1;
}

// ---------- main ----------
const nodeMajor = Number(process.versions.node.split('.')[0]);
if (nodeMajor < 20) { console.error(`Node ${process.versions.node} is too old; install Node 20 or newer.`); process.exit(1); }
if (has('--from-app')) process.exit(fromApp());
if (!exists(CLAUDE_DIR)) fs.mkdirSync(CLAUDE_DIR, { recursive: true });

let out = [];
if (has('--uninstall')) { migrate({ dry, claude }); out = uninstall(); }
else if (has('--rollback')) out = rollback();
else if (has('--update-projects')) out = updateProjects();
else if (has('--doctor')) { ensureLocalConfig(); out = doctor(); }
else {
  out.push(...migrate({ dry, claude })); // before the settings are read
  const cfg = ensureLocalConfig();
  out.push(`kit v${kitVersion()} on ${cfg.machine} (${process.platform}); coding root ${cfg.codingRoot}`);
  out.push(`${installPlugin(has('--update'))}; ${mergeSettings()}; ${writeGlobalMd()}`);
  out.push(hookCommand());
  out.push(...conflicts());
  if (cloud) out.push('cloud session: machine setup, developer tools and Foreman shortcut skipped');
  else out.push(machineSetup(cfg));
  out.push(skillSync());
  if (!cloud) out.push(devTools(), shortcut(cfg));
}
if (!quiet || out.some((l) => l.startsWith('FAIL'))) console.log(out.join('\n'));
if (!has('--doctor') && !has('--uninstall') && !has('--rollback') && !has('--update-projects') && !quiet && !cloud) {
  const shown = REPO.startsWith(HOME + path.sep) ? `~/${path.relative(HOME, REPO).split(path.sep).join('/')}` : kitPathFwd;
  console.log([
    '',
    'ONE STEP FOR YOU: Foreman cannot edit your account instructions.',
    'Open the Claude app: Settings > Your Claude > Instructions. Remove any older Mithtech kit or Foreman lines there, then paste these two lines:',
    '',
    '    Follow the Foreman rules in ~/.claude/CLAUDE.md (installed from mithtech/foreman).',
    `    If they are missing, ask me to run: node ${shown}/kit/install.mjs`,
    '',
    'That page is shared by all your computers (Mac, Windows, Linux). If another computer keeps the kit in a different folder, add one "ask me to run" line per computer.',
    'Then restart Claude Code.',
  ].join('\n'));
}
process.exit(out.some((l) => l.startsWith('FAIL')) ? 1 : 0);
