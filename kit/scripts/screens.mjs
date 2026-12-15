#!/usr/bin/env node
// Compare screens with their approved images: light, dark and phone. Shows only what changed.
//   node kit/scripts/screens.mjs <name>=<url> [<name>=<url> ...]            compare; a new screen is saved as a candidate
//   node kit/scripts/screens.mjs --approve <name>=<url> [...]               take the current look as the approved one
// Approved images: .screens/ in the repo. Differences are written to a temp folder. It reports; exit 2 only when it cannot run.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { git, run, exists, readJSON, KIT, IS_WIN } from '../lib/common.mjs';

const args = process.argv.slice(2), approve = args.includes('--approve');
const pages = args.filter((a) => !a.startsWith('--')).map((a) => a.match(/^([\w-]+)=(https?:\/\/\S+)$/));
if (!pages.length || pages.some((p) => !p)) { console.error('usage: screens.mjs [--approve] <name>=<http url> [...]'); process.exit(2); }
const root = run('npm', ['root', '-g']).out, cli = path.join(root, '@playwright', 'test', 'cli.js');
if (!exists(cli)) { console.error(`screens: Playwright is missing; run node ${KIT}/scripts/devtools.mjs setup`); process.exit(2); }
const top = git(process.cwd(), 'rev-parse', '--show-toplevel').out || process.cwd(), store = path.join(top, '.screens');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-screens-')), out = path.join(tmp, 'out'), j = JSON.stringify;
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"commonjs"}');
fs.writeFileSync(path.join(tmp, 'playwright.config.js'), `module.exports = { testDir: ${j(tmp)}, outputDir: ${j(out)}, retries: 0, reporter: [['json', { outputFile: ${j(path.join(tmp, 'r.json'))} }]],
  snapshotPathTemplate: ${j(store.split(path.sep).join('/'))} + '/{arg}-{projectName}{ext}',
  use: { deviceScaleFactor: 1 }, expect: { toHaveScreenshot: { maxDiffPixels: 20, animations: 'disabled' } },
  projects: [{ name: 'light', use: { viewport: { width: 1280, height: 800 }, colorScheme: 'light' } }, { name: 'dark', use: { viewport: { width: 1280, height: 800 }, colorScheme: 'dark' } }, { name: 'phone', use: { viewport: { width: 390, height: 844 }, colorScheme: 'light' } }] };`);
fs.writeFileSync(path.join(tmp, 'screens.spec.js'), `const { test, expect } = require('@playwright/test');
for (const [name, url] of ${j(pages.map((p) => [p[1], p[2]]))}) test(name, async ({ page }) => { await page.goto(url, { waitUntil: 'load' }); await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {}); await expect(page).toHaveScreenshot(name + '.png', { fullPage: true }); });`);
const had = new Set(exists(store) ? fs.readdirSync(store) : []);
const r = spawnSync(process.execPath, [cli, 'test', '-c', path.join(tmp, 'playwright.config.js'), `--update-snapshots=${approve ? 'all' : 'missing'}`], { cwd: tmp, encoding: 'utf8', timeout: 600000, env: { ...process.env, NODE_PATH: root, CI: '' }, windowsHide: IS_WIN });
const rep = readJSON(path.join(tmp, 'r.json'));
if (!rep) { console.error(`screens: could not run: ${((r.stderr || '') + (r.stdout || '')).trim().split('\n').slice(0, 5).join(' ')}`); process.exit(2); }
let same = 0; const lines = [];
for (const s of rep.suites.flatMap((x) => x.specs)) for (const t of s.tests) {
  const file = `${s.title}-${t.projectName}.png`, res = t.results.at(-1), diff = res.attachments.find((a) => /-diff\.png$/.test(a.path || ''));
  if (approve) lines.push(`approved ${file}`);
  else if (!had.has(file) && exists(path.join(store, file))) lines.push(`new      ${file}: look at .screens/${file}; keep it or delete it`);
  else if (res.status === 'passed') same++;
  else lines.push(diff ? `changed  ${file}: ${diff.path}` : `failed   ${file}: ${(res.error?.message || res.status).replace(/\x1b\[[0-9;]*m/g, '').split('\n')[0].slice(0, 160)}`);
}
console.log(`screens: ${same} unchanged${lines.length ? `, ${lines.length} to look at` : ''}`);
for (const l of lines) console.log(`- ${l}`);
if (!lines.some((l) => /^(changed|failed)/.test(l))) fs.rmSync(tmp, { recursive: true, force: true });
