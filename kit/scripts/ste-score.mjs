#!/usr/bin/env node
// Scores markdown and JSON rule text for ASD-STE100-style compliance (R-15, program kit-rules-v2.2).
// Not part of the gate. The released bullet check (rule C02) is kit/scripts/ste.mjs.
//   node kit/scripts/ste-score.mjs <file|glob...> [--min 80] [--json] [--explain]
// A unit (one sentence) passes when it meets every check:
//   words     instruction <= 20 words, description <= 25 words
//   passive   no form of "be" + past participle
//   verb      the first sentence of an instruction bullet starts with a verb
//   word      no unapproved or vague word (kit/ste/words.json)
// Skipped: code blocks, inline code, tables, front matter, headings, URLs, file paths.
// Opt out per file with the line `<!-- ste: off -->`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WORDS = JSON.parse(fs.readFileSync(path.join(HERE, '..', 'ste', 'words.json'), 'utf8'));
export const LIMITS = { instruction: 20, description: 25 };

const VERBS = new Set(WORDS.verbs);
const STARTERS = new Set(WORDS.starters);
const PARTICIPLES = new Set(WORDS.participles);
const NOT_PARTICIPLES = new Set(WORDS.notParticiples);
const BE = '(?:be|is|are|was|were|been|being|am)';
const PASSIVE = new RegExp(`\\b${BE}\\s+(?:(?:not|also|always|never|then|already|still|first|only)\\s+)*([a-z]+)\\b`, 'gi');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const phraseRe = (p) => new RegExp(`(?<![\\w-])${esc(p).replace(/\\? /g, '\\s+')}(?![\\w-])`, 'i');
const UNAPPROVED = Object.entries(WORDS.unapproved).map(([w, to]) => ({ w, to, re: phraseRe(w) }));
const VAGUE = WORDS.vague.map((w) => ({ w, re: phraseRe(w) }));

export const OPT_OUT = /<!--\s*ste:\s*off\s*-->/i;

const isParticiple = (w) => {
  w = w.toLowerCase();
  if (NOT_PARTICIPLES.has(w)) return false;
  return PARTICIPLES.has(w) || (/..ed$/.test(w) && w.length > 3);
};

// Remove markup that STE checks skip; keep the readable words.
function clean(s) {
  return s
    .replace(/`[^`]*`/g, ' ')
    .replace(/<!--.*?-->/g, ' ')
    .replace(/<[^>\n]+>/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\bhttps?:\/\/\S+/g, ' ')
    .replace(/(^|\s)(?:~|\.{1,2})?\/?[\w.@-]*\/[\w./@*{},-]*/g, ' ')
    .replace(/(^|\s)[\w-]+\.(?:md|mjs|js|ts|tsx|json|jsx|sh|txt|html|css|toml|yaml|yml|rs|py|go)\b/g, ' ')
    .replace(/[*_]{1,3}([^*_]+)[*_]{1,3}/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

// Strip a leading rule id ("E17 ") or short label ("Telling:", "Program: x | Wave: 0" keeps the rest).
function stripLabel(s) {
  s = s.replace(/^[A-Z]\d{2}\s+/, '');
  const m = s.match(/^([A-Za-z][\w ./()-]{0,30}):\s+(?=\S)/);
  if (m && m[1].split(' ').length <= 3) s = s.slice(m[0].length);
  return s;
}

const ABBR = /\b(e\.g|i\.e|etc|vs|approx)\./gi;
export function splitSentences(text) {
  const t = text.replace(ABBR, (m) => m.replace(/\./g, '\u0001'));
  return t
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'(\[])|;\s+/)
    .map((x) => x.replace(/\u0001/g, '.').trim())
    .filter((x) => /[A-Za-z]/.test(x));
}

const wordCount = (s) => s.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
const firstWord = (s) => (s.match(/^[^A-Za-z]*([A-Za-z][A-Za-z'-]*)/) || [])[1]?.toLowerCase() || '';

export function classify(sentence) {
  const w = firstWord(sentence);
  if (VERBS.has(w) || STARTERS.has(w)) return 'instruction';
  if (/\b(must|shall|should)\b/i.test(sentence)) return 'instruction';
  return 'description';
}

// Check one sentence. `bullet` is true for the first sentence of a bullet.
export function checkUnit(sentence, { bullet = false } = {}) {
  const kind = classify(sentence);
  const reasons = [];
  const n = wordCount(sentence);
  if (n > LIMITS[kind]) reasons.push({ check: 'words', msg: `${n} words; the limit for ${kind === 'instruction' ? 'an instruction' : 'a description'} is ${LIMITS[kind]}` });
  for (const m of sentence.matchAll(PASSIVE)) {
    if (isParticiple(m[1])) { reasons.push({ check: 'passive', msg: `passive voice: "${m[0]}"` }); break; }
  }
  if (bullet && kind === 'instruction') {
    const w = firstWord(sentence);
    if (!VERBS.has(w) && !STARTERS.has(w)) reasons.push({ check: 'verb', msg: `an instruction bullet must start with a verb, not "${w}"` });
  }
  for (const u of UNAPPROVED) if (u.re.test(sentence)) reasons.push({ check: 'word', msg: `unapproved word "${u.w}"; use "${u.to}"` });
  for (const v of VAGUE) if (v.re.test(sentence)) reasons.push({ check: 'word', msg: `vague word "${v.w}"; state the fact` });
  return { text: sentence, kind, words: n, pass: reasons.length === 0, reasons };
}

// Markdown to blocks: { text, bullet, line }.
export function extractBlocks(md) {
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  let i = 0;
  if (lines[0]?.trim() === '---') {
    const end = lines.indexOf('---', 1);
    if (end > 0) i = end + 1;
  }
  const blocks = [];
  let cur = null;
  let fence = null;
  const flush = () => { if (cur) blocks.push(cur); cur = null; };
  for (; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    const f = line.match(/^(```|~~~)/);
    if (fence) { if (f && f[1] === fence) fence = null; continue; }
    if (f) { flush(); fence = f[1]; continue; }
    if (!line) { flush(); continue; }
    if (/^\|/.test(line) || /^#{1,6}\s/.test(line) || /^([-*_])(\s*\1){2,}$/.test(line)) { flush(); continue; }
    if (/^<!--.*-->$/.test(line)) { flush(); continue; }
    const b = line.match(/^(?:[-*+]|\d+[.)])\s+(.*)$/);
    if (b) { flush(); cur = { text: b[1], bullet: true, line: i + 1 }; continue; }
    const body = line.replace(/^>\s?/, '');
    if (cur) cur.text += ' ' + body;
    else cur = { text: body, bullet: false, line: i + 1 };
  }
  flush();
  return blocks;
}

function scoreBlocks(blocks) {
  const units = [];
  for (const b of blocks) {
    const text = stripLabel(clean(b.text));
    splitSentences(text).forEach((s, idx) => {
      const sentence = s.replace(/^[^A-Za-z0-9]+/, '');
      if (!/[A-Za-z]/.test(sentence)) return;
      units.push({ line: b.line, ...checkUnit(sentence, { bullet: b.bullet && idx === 0 }) });
    });
  }
  return summarize(units);
}

function summarize(units) {
  const passed = units.filter((u) => u.pass).length;
  const total = units.length;
  return { score: total ? Math.round((passed / total) * 1000) / 10 : 100, passed, total, failed: units.filter((u) => !u.pass), skipped: false };
}

export function scoreMarkdown(md) {
  if (OPT_OUT.test(md)) return { score: 100, passed: 0, total: 0, failed: [], skipped: true };
  return scoreBlocks(extractBlocks(md));
}

// JSON: score every string under the keys text, why and check, at any depth.
const JSON_KEYS = new Set(['text', 'why', 'check']);
export function extractJsonBlocks(value, where = '$', out = []) {
  if (Array.isArray(value)) value.forEach((v, i) => extractJsonBlocks(v, `${where}[${i}]`, out));
  else if (value && typeof value === 'object') {
    const id = typeof value.id === 'string' ? value.id : where;
    for (const [k, v] of Object.entries(value)) {
      if (JSON_KEYS.has(k) && typeof v === 'string') out.push({ text: v, bullet: false, line: `${id}.${k}` });
      else extractJsonBlocks(v, `${where}.${k}`, out);
    }
  }
  return out;
}

export function scoreJson(text) {
  const data = JSON.parse(text);
  if (data && typeof data === 'object' && data._ste === 'off') return { score: 100, passed: 0, total: 0, failed: [], skipped: true };
  return scoreBlocks(extractJsonBlocks(data));
}

export function scoreFile(file) {
  const text = fs.readFileSync(file, 'utf8');
  const r = file.endsWith('.json') ? scoreJson(text) : scoreMarkdown(text);
  return { file, ...r };
}

// Minimal glob: expands * and ** in a path; plain paths pass through.
export function expand(pattern) {
  if (!/[*?]/.test(pattern)) return [pattern];
  return [...fs.globSync(pattern)].sort();
}

function main(argv) {
  const args = [];
  let min = 80, json = false, explain = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--min') min = Number(argv[++i]);
    else if (argv[i] === '--json') json = true;
    else if (argv[i] === '--explain') explain = true;
    else args.push(argv[i]);
  }
  if (!args.length || Number.isNaN(min)) {
    console.error('usage: node kit/scripts/ste-score.mjs <file|glob...> [--min 80] [--json] [--explain]');
    return 2;
  }
  const files = args.flatMap(expand);
  if (!files.length) { console.error('no files match'); return 2; }
  const results = files.map((f) => ({ ...scoreFile(f), min }));
  const under = results.filter((r) => r.score < min);
  if (json) {
    console.log(JSON.stringify(results.map((r) => ({ ...r, ok: r.score >= min, failed: r.failed.map(({ line, text, kind, words, reasons }) => ({ line, text, kind, words, reasons })) })), null, 2));
  } else {
    for (const r of results) {
      console.log(`${r.score.toFixed(1)}%  ${r.passed}/${r.total}  ${r.file}${r.skipped ? '  (skipped: ste off)' : ''}${r.score < min ? `  UNDER ${min}` : ''}`);
      for (const u of r.failed) {
        console.log(`  ${u.line}: ${u.text.length > 90 ? u.text.slice(0, 87) + '...' : u.text}`);
        for (const x of u.reasons) console.log(`    - ${explain ? `[${x.check}] ` : ''}${x.msg}`);
      }
    }
    if (explain) console.log('\nChecks: words (20 instruction, 25 description), passive (be + participle), verb (instruction bullet starts with a verb), word (unapproved or vague).');
  }
  return under.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) process.exit(main(process.argv.slice(2)));
