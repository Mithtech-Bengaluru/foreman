#!/usr/bin/env node
// Quick checks on the lines you changed: secrets (gitleaks), Python (Ruff), Frappe rules (Semgrep), and the
// audit checks below (F13, F28, M10, R02, R01, R05, E25, V02). It only reports and always exits 0 (2 when it
// cannot run). gate.mjs runs it after a pass.
//   node kit/scripts/check-changed.mjs [--base <ref>] [--types]     --types also runs the type generator (R05; it may write files)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { git, run, exists, readText, CLAUDE_DIR } from '../lib/common.mjs';
import { checkChanged, report } from '../lib/checks.mjs';
import { changedFiles, addedLines } from '../lib/changed.mjs';

const isTest = (f) => /(^|\/)(tests?|__tests__|spec)\//.test(f) || /(^|\/)test_[^/]*$/.test(f) || /\.(test|spec)\.[jt]sx?$/.test(f) || /_test\.(py|rs|go)$/.test(f);
const NET = ['reqwest', 'hyper', 'ureq', 'curl', 'isahc', 'surf', 'attohttpc', 'tokio-tungstenite', 'tungstenite'];
const SPEECH = ['text_to_audio', 'voice_clone', 'voice_design'];

// Line rules: [id, file test, line test, message]. A rule applies to added lines only.
export const LINE_RULES = [
  ['F28', (f) => f.endsWith('.py') && !isTest(f), /\bfrappe\.(init|connect)\(/, 'F28: frappe.init or frappe.connect outside tests'],
  ['M10', (f) => /\.tsx?$/.test(f) && !f.endsWith('.d.ts'), /:\s*any\b|\bas\s+any\b/, 'M10: any type; name the real type'],
  ['R02', (f) => f.endsWith('.rs') && !isTest(f), /\.unwrap\(\)|\btodo!\(/, 'R02: unwrap or todo! outside tests'],
  ['E25', (f) => /\.(tsx|jsx|css|scss|vue|html|svelte)$/.test(f), /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/, 'E25: raw colour; use a TonalDepth token'],
  ['E25', (f) => /\.(tsx|jsx|vue|html|svelte)$/.test(f), /<select\b/, 'E25: native <select>; use TonalDepth Select, Combobox or DropdownMenu'],
];

// Added lines of one file: [{ n, text }] (all lines when `added` has no entry, as for an untracked file).
function linesOf(text, added) { return text.split('\n').map((text, i) => ({ n: i + 1, text })).filter((l) => !added || added.has(l.n)); }

// text -> findings for one file; `cfgFrom` stops Rust scanning at the first #[cfg(test)]
export function scanFile(file, text, added) {
  const out = [];
  let ls = linesOf(text, added);
  if (file.endsWith('.rs')) { const cut = text.split('\n').findIndex((l) => /#\[cfg\(test\)\]/.test(l)); if (cut >= 0) ls = ls.filter((l) => l.n <= cut); }
  for (const [id, applies, re, what] of LINE_RULES) {
    if (!applies(file)) continue;
    for (const l of ls) {
      if (id === 'E25' && /--td-|tonaldepth/i.test(l.text)) continue;
      if (re.test(l.text)) out.push({ tool: id, where: `${file}:${l.n}`, what });
    }
  }
  // F13: a fixtures entry for Custom Field or Property Setter without filters exports every site's fields
  if (file.endsWith('hooks.py')) {
    const m = text.replace(/\n/g, ' ');
    for (const x of m.matchAll(/\{[^{}]*["']dt["']\s*:\s*["'](Custom Field|Property Setter)["'][^{}]*\}/g)) if (!/filters/.test(x[0])) out.push({ tool: 'F13', where: `${file}:${text.slice(0, x.index).split('\n').length}`, what: `F13: fixtures entry for ${x[1]} has no filters` });
    for (const x of m.matchAll(/fixtures\s*=\s*\[([^\]]*)\]/g)) for (const s of x[1].matchAll(/(^|,)\s*["'](Custom Field|Property Setter)["']\s*(?=,|$)/g)) out.push({ tool: 'F13', where: file, what: `F13: fixtures lists ${s[2]} as a bare name, without filters` });
  }
  return out;
}

// cargo tree of each changed core crate: a network crate in it breaks R01
export function networkIn(treeText) { return NET.filter((n) => new RegExp(`^${n.replace(/-/g, '[-_]')} v`, 'm').test(treeText)); }

// V02: calls to MiniMax speech tools in a guard log (JSON lines or plain text)
export function speechCalls(logText) { return logText.split('\n').filter((l) => SPEECH.some((s) => l.includes(s))); }

export function auditChecks(top, given, { sh = run, types = false, claudeDir = CLAUDE_DIR } = {}) {
  const { base, files } = changedFiles(top, given), added = addedLines(top, base), found = [], skipped = [];
  for (const f of files) {
    const p = path.join(top, f);
    if (!exists(p) || !fs.statSync(p).isFile() || fs.statSync(p).size > 2e6) continue;
    found.push(...scanFile(f, readText(p), added.get(f)));
  }
  // R01: core crates
  const crates = [...new Set(files.filter((f) => f.endsWith('.rs') || f.endsWith('Cargo.toml')).map((f) => { let d = path.dirname(f); while (d !== '.' && !exists(path.join(top, d, 'Cargo.toml'))) d = path.dirname(d); return exists(path.join(top, d, 'Cargo.toml')) ? d : null; }).filter(Boolean))].filter((d) => /core/i.test(path.basename(d === '.' ? top : d)));
  for (const d of crates) {
    const r = sh('cargo', ['tree', '-e', 'normal', '--prefix', 'none'], { cwd: path.join(top, d), timeout: 120000, maxBuffer: 64 << 20 });
    if (!r.out) { skipped.push('cargo (R01)'); break; }
    for (const n of networkIn(r.out)) found.push({ tool: 'R01', where: `${d}/Cargo.toml`, what: `R01: core crate depends on network crate ${n}` });
  }
  // R05: only on request, because the generator writes files
  if (types) {
    let pkg = null; try { pkg = JSON.parse(readText(path.join(top, 'package.json'))); } catch { /* none */ }
    const s = Object.keys(pkg?.scripts || {}).find((k) => /^(gen(erate)?[:-]types|types[:-]gen(erate)?|codegen)$/.test(k));
    if (!s) skipped.push('types script (R05)');
    else {
      const before = git(top, 'status', '--porcelain').out;
      sh('npm', ['run', '-s', s], { cwd: top, timeout: 300000, maxBuffer: 64 << 20 });
      const after = git(top, 'status', '--porcelain').out;
      if (after !== before) found.push({ tool: 'R05', where: 'package.json', what: `R05: generated types differ after \`npm run ${s}\`; commit them` });
    }
  }
  // V02: speech tool calls in the guard log
  const log = path.join(claudeDir, 'foreman', 'guard.jsonl');
  if (exists(log)) for (const l of speechCalls(readText(log)).slice(-3)) found.push({ tool: 'V02', where: 'guard.jsonl', what: `V02: MiniMax speech tool call: ${l.slice(0, 120)}` });
  return { found, skipped };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const i = process.argv.indexOf('--base'), base = i >= 0 ? process.argv[i + 1] : null;
  const top = git(process.cwd(), 'rev-parse', '--show-toplevel').out;
  if (!top) { console.error('check-changed: not inside a git repo'); process.exit(2); }
  try {
    const r = checkChanged(top, base), a = auditChecks(top, base, { types: process.argv.includes('--types') });
    r.found.push(...a.found); r.skipped.push(...a.skipped);
    console.log(`check-changed: ${r.files.length} file(s) since ${r.ref}; ${r.found.length ? `${r.found.length} finding(s)` : 'clean'}${r.skipped.length ? `; skipped: ${[...new Set(r.skipped)].join(', ')}` : ''}`);
    for (const l of report(r)) console.log(l);
  } catch (e) { console.error(`check-changed: ${e.message}`); process.exit(2); }
}
