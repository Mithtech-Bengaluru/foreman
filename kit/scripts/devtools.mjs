#!/usr/bin/env node
// The developer tools the kit installs, on macOS (Homebrew), Windows (winget) and Linux (Homebrew, uv or cargo). The list is kit/devtools.json.
//   node kit/scripts/devtools.mjs            what is set up and what is missing (changes nothing)
//   node kit/scripts/devtools.mjs setup      install what is missing and configure git; safe to run again
// install.mjs runs setup. A tool that fails is reported and never stops the kit install.
import fs from 'node:fs';
import path from 'node:path';
import { KIT, HOME, CLAUDE_DIR, IS_WIN, backup, run, exists, readText, readJSON, localConfig } from '../lib/common.mjs';

const D = readJSON(path.join(KIT, 'devtools.json')), cfg = localConfig(), setup = process.argv[2] === 'setup';
if (process.argv[2] && !setup) { console.error('usage: devtools.mjs [setup]'); process.exit(2); }
if (cfg.tools === false) { console.log('developer tools: turned off in the local config'); process.exit(0); }
const MAC = process.platform === 'darwin', LINUX = !MAC && !IS_WIN;

const CACHE = path.join(HOME, '.cache', 'mithtech-kit'), LONG = { timeout: 1200000, maxBuffer: 64 << 20 };
const on = (bin) => run(IS_WIN ? 'where' : 'which', [bin]).code === 0;
const once = (f) => { let v; return () => (v ??= f()); };
const brew = once(() => run('brew', ['list', '--versions'], LONG).out.split('\n').map((l) => l.split(' ')[0]));
const npmRoot = run('npm', ['root', '-g']).out;
const at = (s) => { const i = s.lastIndexOf('@'); return [s.slice(0, i), s.slice(i + 1)]; };
const npmAt = (root, s) => { const [n, v] = at(s); return readJSON(path.join(root, n, 'package.json'), {}).version === v; };
const ver = (bin) => run(bin, ['--version']).code === 0;

const skipped = [], items = [];
for (const t of D.tools) {
  if ((cfg.toolsExclude || []).includes(t.id)) { skipped.push(`${t.id} (local config)`); continue; }
  if (t.needs && !on(t.needs)) { skipped.push(`${t.id} (no ${t.needs})`); continue; }
  if (t.npm) items.push({ n: t.npm, ok: () => npmAt(npmRoot, t.npm) || (!!t.bin && on(t.bin)), fix: () => run('npm', ['install', '-g', t.npm], LONG) });
  else if (!IS_WIN && t.mac && (MAC || on('brew'))) items.push({ n: t.id, ok: () => brew().includes(t.mac) || on(t.bin), fix: () => run('brew', ['install', t.mac], LONG) });
  else if (IS_WIN && t.win) items.push({ n: t.id, ok: () => on(t.bin) || run('winget', ['list', '--id', t.win, '-e', '--accept-source-agreements'], LONG).code === 0, fix: () => run('winget', ['install', '--id', t.win, '-e', '--silent', '--accept-package-agreements', '--accept-source-agreements'], LONG) });
  else if (!MAC && t.uv && on('uv')) items.push({ n: t.id, ok: () => on(t.bin), fix: () => run('uv', ['tool', 'install', t.uv.replace('@', '==')], LONG) });
  else if (!MAC && t.cargo && on('cargo')) items.push({ n: t.id, ok: () => on(t.bin), fix: () => run('cargo', ['install', '--locked', t.cargo], LONG) });
  else if (LINUX && on(t.bin)) items.push({ n: t.id, ok: () => true });
  else if (!MAC) skipped.push(`${t.id} (${LINUX ? 'needs Homebrew, uv or cargo' : `needs ${t.uv ? 'uv' : 'cargo'}; run the install again`})`);
}
// TypeScript 7 in a folder of its own: the language server needs version 5 as the global one (typecheck.mjs uses 7)
const TS7 = path.join(CACHE, 'ts7');
items.push({ n: `TypeScript ${D.typescript7} (fast type checks)`, ok: () => npmAt(path.join(TS7, 'node_modules'), `typescript@${D.typescript7}`), fix: () => { fs.mkdirSync(TS7, { recursive: true }); return run('npm', ['install', '--prefix', TS7, '--no-audit', '--no-fund', `typescript@${D.typescript7}`], LONG); } });
// the look of Foreman; from Mithtech's private registry, so it needs the registry login. Without it Foreman looks plain
const TD = path.join(CACHE, 'tonaldepth');
// the scope lives on npm.po5.in; without this flag npm asks registry.npmjs.org and gets a 404 (2026-12-15)
const TD_SCOPE = '--@mithtech-bengaluru:registry=https://npm.po5.in/';
items.push({ n: `TonalDepth ${D.tonaldepth} (look of Foreman)`, ok: () => npmAt(path.join(TD, 'node_modules'), `@mithtech-bengaluru/tonaldepth-core@${D.tonaldepth}`), fix: () => { fs.mkdirSync(TD, { recursive: true }); return run('npm', ['install', '--prefix', TD, '--no-audit', '--no-fund', '--ignore-scripts', TD_SCOPE, `@mithtech-bengaluru/tonaldepth-core@${D.tonaldepth}`], LONG); } });
const PW = process.env.PLAYWRIGHT_BROWSERS_PATH || (MAC ? path.join(HOME, 'Library', 'Caches', 'ms-playwright') : LINUX ? path.join(HOME, '.cache', 'ms-playwright') : path.join(process.env.LOCALAPPDATA || HOME, 'ms-playwright'));
if (!(cfg.toolsExclude || []).includes('playwright')) items.push({ n: 'Playwright browser (Chromium)', ok: () => { const want = (readJSON(path.join(npmRoot, '@playwright', 'test', 'node_modules', 'playwright-core', 'browsers.json')) || readJSON(path.join(npmRoot, 'playwright-core', 'browsers.json')) || { browsers: [] }).browsers.find((b) => b.name === 'chromium-headless-shell'); return !!want && exists(path.join(PW, `chromium_headless_shell-${want.revision}`)); }, fix: () => run('playwright', ['install', '--only-shell', 'chromium'], LONG) });
const RULES = path.join(CACHE, 'semgrep-frappe');
items.push({ n: 'Semgrep rules for Frappe', ok: () => exists(RULES) && run('git', ['-C', RULES, 'rev-parse', 'HEAD']).out === D.semgrepRules.commit, fix: () => { if (!exists(RULES)) { fs.mkdirSync(CACHE, { recursive: true }); run('git', ['clone', '--quiet', D.semgrepRules.url, RULES], LONG); } else run('git', ['-C', RULES, 'fetch', '--quiet'], LONG); return run('git', ['-C', RULES, 'checkout', '--quiet', '--detach', D.semgrepRules.commit]); } });

// git: remember conflict fixes; merge by syntax, but only once Mergiraf starts, or every merge would fail
const gitGet = (k) => run('git', ['config', '--global', k]).out;
const gitItem = (k, v, when = () => true) => items.push({ n: `git ${k}`, when, ok: () => gitGet(k) === v, fix: () => run('git', ['config', '--global', k, v]) });
const ATTR = gitGet('core.attributesFile') ? gitGet('core.attributesFile').replace(/^~(?=[\\/])/, HOME) : path.join(process.env.XDG_CONFIG_HOME || path.join(HOME, '.config'), 'git', 'attributes');
const mergiraf = once(() => ver('mergiraf'));
gitItem('rerere.enabled', 'true');
gitItem('merge.mergiraf.name', 'mergiraf', mergiraf);
gitItem('merge.mergiraf.driver', 'mergiraf merge --git %O %A %B -s %S -x %X -y %Y -p %P -l %L', mergiraf);
items.push({ n: 'git merge attributes', when: mergiraf, ok: () => D.mergeFiles.every((e) => readText(ATTR).includes(`*.${e} merge=mergiraf`)), fix: () => {
  const cur = readText(ATTR), add = D.mergeFiles.map((e) => `*.${e} merge=mergiraf`).filter((l) => !cur.includes(l));
  fs.mkdirSync(path.dirname(ATTR), { recursive: true });
  fs.writeFileSync(ATTR, `${cur}${cur && !cur.endsWith('\n') ? '\n' : ''}# Mergiraf: syntax-aware merges (Mithtech kit)\n${add.join('\n')}\n${cur.includes('package-lock.json merge') ? '' : 'package-lock.json merge\n'}`);
  return { code: 0 };
} });
// Cargo: share builds through sccache and cap the build jobs (4), so parallel builds do not overload the computer
const CARGO = path.join(process.env.CARGO_HOME || path.join(HOME, '.cargo'), 'config.toml');
const cargoSet = (k) => [CARGO, path.join(HOME, '.cargo', 'config.toml')].some((f) => new RegExp(`^\\s*(build\\.)?${k}\\s*=`, 'm').test(readText(f)));
const cargoItem = (n, k, v, env, when = () => true) => items.push({ n, when, ok: () => !!process.env[env] || cargoSet(k), fix: () => {
  const cur = readText(CARGO), line = `${k} = ${v}\n`;
  fs.mkdirSync(path.dirname(CARGO), { recursive: true });
  if (cur) backup(CARGO);
  fs.writeFileSync(CARGO, /^\[build\][ \t]*\r?$/m.test(cur) ? cur.replace(/^\[build\][ \t]*\r?\n?/m, (m) => `${m.trimEnd()}\n${line}`) : `${cur}${cur && !cur.endsWith('\n') ? '\n' : ''}[build]\n${line}`);
  return { code: 0 };
} });
if (on('cargo')) {
  cargoItem('Cargo build jobs capped at 4', 'jobs', '4', 'CARGO_BUILD_JOBS');
  if (!(cfg.toolsExclude || []).includes('sccache')) cargoItem('Cargo uses sccache', 'rustc-wrapper', '"sccache"', 'RUSTC_WRAPPER', () => ver('sccache'));
}
const plugins = () => readText(path.join(CLAUDE_DIR, 'plugins', 'installed_plugins.json'));
for (const n of D.plugins) items.push({ n: `Claude plugin ${n}`, ok: () => plugins().includes(`${n}@claude-plugins-official`), fix: () => { run('claude', ['plugin', 'marketplace', 'add', 'anthropics/claude-plugins-official'], LONG); return run('claude', ['plugin', 'install', `${n}@claude-plugins-official`, '--scope', 'user', '-y'], LONG); } });

let bad = 0, done = 0;
for (const i of items) {
  if (i.ok()) { if (!setup) console.log(`ok      ${i.n}`); continue; }
  if (!setup) { bad++; console.log(`missing ${i.n}`); continue; }
  if (i.when && !i.when()) { bad++; console.log(`later   ${i.n}: its program does not start yet; open a new terminal and run the kit install again`); continue; }
  console.log(`setting up ${i.n} ...`);
  const r = i.fix(), good = i.ok() || (IS_WIN && r.code === 0); // Windows shows a new program only to new terminals
  if (good) done++; else { bad++; console.log(`FAILED  ${i.n}: ${(r.err || r.out || 'no message').split('\n').filter((l) => l.trim() && !/complete log of this run/.test(l)).pop()?.slice(0, 200)}`); }
}
if (skipped.length) console.log(`skipped: ${skipped.join(', ')}`);
console.log(`developer tools: ${items.length - bad} of ${items.length} ready${done ? `, ${done} set up now` : ''}${bad ? `; ${bad} ${setup ? 'to look at' : 'missing (node kit/scripts/devtools.mjs setup)'}` : ''}`);
process.exit(bad ? 1 : 0);
