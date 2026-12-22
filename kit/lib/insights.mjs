// What slowed recent sessions: guard blocks, test runs, repeated runs and questions. Reads this computer's Claude Code
// transcripts, sends nothing anywhere and uses no tokens. Commands are reduced to a kind; their text is never returned.
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { CLAUDE_DIR } from './common.mjs';
import { escaped } from './runs.mjs';
import { kindsOf } from './questions.mjs';

const KINDS = [
  ['Kit gate', /\bnode\b.*\bgate\.mjs\b(?!.*--(status|init|escaped))|\bgit ship\b/], ['Changed tests', /\bnode\b.*\btest-changed\.mjs\b/],
  ['Frappe tests', /\bbench\b.*\brun-(parallel-)?tests\b/], ['Rust tests', /\bcargo\s+(nextest|test)\b/], ['Rust checks', /\bcargo\s+(clippy|check|build|fmt)\b/],
  ['JavaScript tests', /\b(vitest|jest|playwright test)\b|\b(npm|pnpm|yarn|bun)\b[^;&|]*\b(test|gate)\b/], ['JavaScript checks', /\b(eslint|tsc)\b|\b(npm|pnpm|yarn|bun)\b[^;&|]*\b(lint|typecheck|build)\b/],
  ['Python tests', /\bpytest\b|\bunittest\b/], 
  ['Frappe migrate', /\bbench\b[^;&|]*\bmigrate\b/], ['Frappe new or restored site', /\bbench\b[^;&|]*\b(restore|new-site|reinstall)\b/], ['Frappe build', /\bbench\b[^;&|]*\bbuild\b/], ['Frappe backup', /\bbench\b[^;&|]*\bbackup\b/],
];
const TESTS = new Set(['Kit gate', 'Changed tests', 'Frappe tests', 'Rust tests', 'JavaScript tests', 'Python tests']);
// Only commands that run something count. A search, a print, a commit message or a script text that names a test tool does not.
const READS = /^(\w+=\S*\s+)*(grep|rg|cat|sed|awk|ls|echo|printf|head|tail|find|wc|which|type|pgrep|pkill|ps|cd|export|command -v|git (?!ship\b)[\w-]+|gh|#)(\s|$)/;
export const parts = (c) => c.replace(/<<-?\s*(['"]?)(\w+)\1[\s\S]*?\n\s*\2\b/g, ' ').split(/&&|\|\||[;|\n]/).map((s) => s.trim().replace(/^[({\s]+/, '')).filter((s) => s && !READS.test(s));
const hit = (c) => { const ps = parts(c); for (const [kind, re] of KINDS) { const part = ps.find((s) => re.test(s)); if (part) return { kind, part }; } return null; };
export const kindOf = (c) => hit(c)?.kind;
// A full run names no test file, module or test; a whole package counts as full.
const NARROW = { 'Changed tests': /./, 'Kit gate': /(?!)/, 'Frappe tests': /--(module|doctype|test|case)\b/, 'Rust tests': /\s-p\s|--package|--test\s/ };
export const isFull = (kind, part) => !(NARROW[kind] || /\.(test|spec)\b|\b(vitest|jest)\s+(run|related)\s+[^-\s]|\s-[tk]\s|::|\btest_\w+|\S+\.py\b/).test(part);
// Minutes inside the tests, as the runner printed them; null when the output has no time.
export function insideMin(text) {
  let s = 0, n = 0;
  for (const m of text.replace(/\x1b\[[0-9;]*m/g, '').matchAll(/\bRan \d+ tests? in ([\d.]+)s|^\s*Duration\s+([\d.]+)(ms|s)\b|\bfinished in ([\d.]+)s|\b(?:passed|failed)\b[^\n]* in ([\d.]+)s/gm)) { s += m[2] ? Number(m[2]) / (m[3] === 'ms' ? 1000 : 1) : Number(m[1] || m[4] || m[5]); n++; }
  return n ? s / 60 : null;
}
const ms = (s) => Date.parse(s) || 0;

const seen = new Set(); // a forked session repeats its parent's history: count each call once
async function scanFile(file, since, acc) {
  const open = new Map(); let edited = true, lastTest = '';
  const project = path.basename(path.dirname(file)).replace(/^-/, '').split('-Coding-').pop();
  const rl = readline.createInterface({ input: fs.createReadStream(file, 'utf8'), crlfDelay: Infinity });
  for await (const l of rl) {
    if (!/tool_use|tool_result|"usage"/.test(l)) continue;
    let d; try { d = JSON.parse(l); } catch { continue; }
    const t = ms(d.timestamp), c = d.message?.content, us = d.type === 'assistant' && d.message?.usage;
    if (us && t >= since && d.message.id && !seen.has(d.message.id)) { // one message is written several times, with the same id
      seen.add(d.message.id);
      const day = d.timestamp.slice(0, 10), o = us.output_tokens || 0, i = (us.input_tokens || 0) + (us.cache_creation_input_tokens || 0), k = us.cache_read_input_tokens || 0;
      for (const b of [(acc.tokens.days[day] ||= { out: 0, in: 0, cached: 0 }), (acc.tokens.projects[project] ||= { out: 0, in: 0, cached: 0 })]) { b.out += o; b.in += i; b.cached += k; }
    }
    if (!Array.isArray(c)) continue;
    for (const x of c) {
      if (x.type === 'tool_use') {
        if (seen.has(x.id)) continue;
        seen.add(x.id);
        if (/^(Edit|Write|MultiEdit|NotebookEdit)$/.test(x.name)) edited = true;
        open.set(x.id, { name: x.name, cmd: x.name === 'Bash' ? String(x.input?.command || '') : '', asks: x.name === 'AskUserQuestion' ? kindsOf(x.input) : null, t });
      } else if (x.type === 'tool_result') {
        const u = open.get(x.tool_use_id); open.delete(x.tool_use_id);
        if (!u || t < since) continue;
        const text = typeof x.content === 'string' ? x.content : (x.content || []).map((y) => y.text || '').join(' ');
        const mins = Math.max(0, (t - u.t) / 60000);
        const why = /hook error/.test(text) && (text.match(/(?:Mithtech kit|Foreman): ([^\n]{5,160})/) || [])[1];
        if (why) { const k = why.replace(/ If this block is wrong.*/, '').replace(/(site|of|file) [\w./-]*[./][\w./-]*/g, '$1 …').replace(/^[\w./-]*[./][\w./-]* is/, '… is').trim(); const b = (acc.blocks[k] ||= { n: 0, projects: new Set() }); b.n++; b.projects.add(project); continue; }
        if (u.name === 'AskUserQuestion') { acc.questions.n++; acc.questions.mins.push(mins); if (mins > 10) acc.questions.long++; for (const k of u.asks) { const b = (acc.questions.kinds[k] ||= { n: 0, min: 0 }); b.n++; b.min += mins / u.asks.length; } continue; }
        const h = u.cmd && hit(u.cmd), kind = h?.kind; if (!kind || mins > 180) continue;
        const r = (acc.runs[kind] ||= { n: 0, min: 0, long: 0, longMin: 0, repeats: 0, repeatMin: 0, failed: 0, ...(TESTS.has(kind) ? { full: 0, fullMin: 0, timedMin: 0, insideMin: 0 } : {}) });
        r.n++; r.min += mins; if (mins > 5) { r.long++; r.longMin += mins; } if (x.is_error) r.failed++;
        if (TESTS.has(kind)) { if (isFull(kind, h.part)) { r.full++; r.fullMin += mins; } const i = insideMin(text); if (i !== null) { r.timedMin += mins; r.insideMin += Math.min(i, mins); } }
        if (TESTS.has(kind)) { const same = u.cmd.replace(/\s+/g, ' '); if (!edited && same === lastTest) { r.repeats++; r.repeatMin += mins; } lastTest = same; edited = false; }
        acc.sessions.add(file);
      }
    }
  }
}
const median = (l) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };

export async function insights(days = 14) {
  const since = Date.now() - days * 864e5, acc = { blocks: {}, runs: {}, questions: { n: 0, mins: [], long: 0, kinds: {} }, tokens: { days: {}, projects: {} }, sessions: new Set() };
  seen.clear();
  const root = path.join(CLAUDE_DIR, 'projects'), files = [];
  const walk = (d, depth) => { let l = []; try { l = fs.readdirSync(d, { withFileTypes: true }); } catch { return; } for (const e of l) { const p = path.join(d, e.name); if (e.isDirectory()) { if (depth < 4) walk(p, depth + 1); } else if (e.name.endsWith('.jsonl') && fs.statSync(p).mtimeMs > since) files.push(p); } };
  walk(root, 0);
  for (const f of files) { try { await scanFile(f, since, acc); } catch { /* a file being written */ } }
  const round = (n) => Math.round(n * 10) / 10;
  const tok = (o) => Object.entries(o).map(([name, v]) => ({ name, ...v }));
  return { days, transcripts: files.length, sessions: acc.sessions.size, at: new Date().toISOString(),
    blocks: Object.entries(acc.blocks).map(([why, b]) => ({ why, n: b.n, projects: b.projects.size })).sort((a, b) => b.n - a.n),
    runs: Object.entries(acc.runs).map(([kind, r]) => ({ kind, ...r, min: round(r.min), longMin: round(r.longMin), repeatMin: round(r.repeatMin), avg: round(r.min / r.n), ...(r.full === undefined ? {} : { fullMin: round(r.fullMin), timedMin: round(r.timedMin), insideMin: round(r.insideMin) }) })).sort((a, b) => b.min - a.min),
    escaped: escaped(days),
    tokens: { days: tok(acc.tokens.days).sort((a, b) => (a.name < b.name ? -1 : 1)), projects: tok(acc.tokens.projects).sort((a, b) => b.out - a.out).slice(0, 10) },
    questions: { n: acc.questions.n, long: acc.questions.long, median: round(median(acc.questions.mins)), hours: round(acc.questions.mins.reduce((a, b) => a + b, 0) / 60),
      kinds: Object.entries(acc.questions.kinds).map(([kind, b]) => ({ kind, n: b.n, hours: round(b.min / 60) })).sort((a, b) => b.n - a.n) } };
}

// The test numbers as a few lines: `node kit/foreman.mjs tests [days]`
export function testReport(i) {
  const l = i.runs.filter((r) => TESTS.has(r.kind)), sum = (k) => l.reduce((a, r) => a + (r[k] || 0), 0), h = (m) => `${(m / 60).toFixed(1)} h`, pc = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : 'none');
  const e = Object.entries(i.escaped.kinds).map(([k, n]) => `${k} ${n}`).join(', ');
  return [`Tests in the last ${i.days} days: ${sum('n')} runs, ${h(sum('min'))} added up (runs overlap)`,
    `- full runs: ${sum('full')}, ${h(sum('fullMin'))}; over 5 minutes: ${sum('long')}, ${h(sum('longMin'))}`,
    `- inside the tests: ${pc(sum('insideMin'), sum('timedMin'))} of the ${h(sum('timedMin'))} where the output shows a time; the rest is set-up and waiting`,
    `- bugs found after a passed gate: ${i.escaped.n}${e ? ` (${e})` : ''}`,
    ...l.map((r) => `- ${r.kind}: ${r.n} runs, ${h(r.min)}, ${r.full} full, ${pc(r.insideMin, r.timedMin)} inside the tests`)].join('\n');
}
