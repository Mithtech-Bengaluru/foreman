#!/usr/bin/env node
// Developer tools on this computer (macOS with Homebrew). Plan and reasons: docs/programs/dev-tools/plan.md.
//   node kit/scripts/devtools.mjs            what is set up and what is missing (changes nothing)
//   node kit/scripts/devtools.mjs setup      install what is missing and configure git; safe to run again
import fs from 'node:fs';
import path from 'node:path';
import { HOME, run, exists, readText } from '../lib/common.mjs';

const BREW = ['mergiraf', 'ast-grep', 'pyright', 'gitleaks', 'ruff', 'semgrep', 'cargo-nextest', 'osv-scanner'];
// npm, not Homebrew, for TypeScript: Homebrew ships TypeScript 7, which has no tsserver
const NPM = { 'typescript-language-server': '6.1.0', typescript: '5.9.3', 'squawk-cli': '2.75.0' };
const PLUGINS = ['typescript-lsp', 'pyright-lsp'];
const RULES = path.join(HOME, '.cache', 'mithtech-kit', 'semgrep-frappe'), RULES_URL = 'https://github.com/frappe/semgrep-rules', RULES_SHA = '81a6e3d47a328249e8ddf04c586e493dd5553002';
const ATTR = path.join(HOME, '.config', 'git', 'attributes');
const EXT = ['js', 'jsx', 'mjs', 'cjs', 'ts', 'tsx', 'py', 'rs', 'json'];
const GIT = { 'rerere.enabled': 'true', 'merge.mergiraf.name': 'mergiraf', 'merge.mergiraf.driver': 'mergiraf merge --git %O %A %B -s %S -x %X -y %Y -p %P -l %L' };
const gitGet = (k) => run('git', ['config', '--global', k]).out;
const npmRoot = run('npm', ['root', '-g']).out;

const items = [
  ...BREW.map((n) => ({ n, ok: () => run('brew', ['list', '--versions', n]).code === 0, fix: () => run('brew', ['install', n], { timeout: 900000 }) })),
  ...Object.entries(NPM).map(([n, v]) => ({ n: `${n}@${v}`, ok: () => new RegExp(`"version": "${v.replaceAll('.', '\\.')}"`).test(readText(path.join(npmRoot, n, 'package.json'))), fix: () => run('npm', ['install', '-g', `${n}@${v}`], { timeout: 300000 }) })),
  ...Object.entries(GIT).map(([k, v]) => ({ n: `git ${k}`, ok: () => gitGet(k) === v, fix: () => run('git', ['config', '--global', k, v]) })),
  { n: 'git merge attributes', ok: () => EXT.every((e) => readText(ATTR).includes(`*.${e} merge=mergiraf`)), fix: () => {
    fs.mkdirSync(path.dirname(ATTR), { recursive: true });
    const cur = readText(ATTR), add = EXT.map((e) => `*.${e} merge=mergiraf`).filter((l) => !cur.includes(l));
    fs.writeFileSync(ATTR, `${cur}${cur && !cur.endsWith('\n') ? '\n' : ''}# Mergiraf: syntax-aware merges (Mithtech kit devtools)\n${add.join('\n')}\n${cur.includes('package-lock.json merge') ? '' : 'package-lock.json merge\n'}`);
    return { code: 0 };
  } },
  { n: 'Semgrep rules for Frappe', ok: () => run('git', ['-C', RULES, 'rev-parse', 'HEAD']).out === RULES_SHA, fix: () => { if (!exists(RULES)) run('git', ['clone', '--quiet', RULES_URL, RULES], { timeout: 120000 }); else run('git', ['-C', RULES, 'fetch', '--quiet']); return run('git', ['-C', RULES, 'checkout', '--quiet', '--detach', RULES_SHA]); } },
  ...PLUGINS.map((n) => ({ n: `Claude plugin ${n}`, ok: () => readText(path.join(HOME, '.claude', 'plugins', 'installed_plugins.json')).includes(`${n}@claude-plugins-official`), fix: () => run('claude', ['plugin', 'install', `${n}@claude-plugins-official`, '--scope', 'user', '-y'], { timeout: 120000 }) })),
];
const setup = process.argv[2] === 'setup';
if (process.argv[2] && !setup) { console.error('usage: devtools.mjs [setup]'); process.exit(2); }
if (process.platform !== 'darwin') { console.error('devtools: setup knows Homebrew on macOS only; the kit works without these tools'); process.exit(2); }
if (gitGet('core.attributesFile')) console.log(`note: core.attributesFile is ${gitGet('core.attributesFile')}; git ignores ${ATTR}`);
let bad = 0;
for (const i of items) {
  if (i.ok()) { if (!setup) console.log(`ok      ${i.n}`); continue; }
  if (!setup) { bad++; console.log(`missing ${i.n}`); continue; }
  const r = i.fix(), good = i.ok();
  if (!good) bad++;
  console.log(`${good ? 'set up ' : 'FAILED '} ${i.n}${good ? '' : `: ${(r.err || r.out || '').split('\n')[0]}`}`);
}
console.log(bad ? `${bad} item(s) ${setup ? 'failed' : 'missing; run: node kit/scripts/devtools.mjs setup'}` : 'developer tools: all set up');
process.exit(bad ? 1 : 0);
