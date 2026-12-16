// What slowed recent sessions: guard blocks, test runs, repeated runs and questions. Reads this computer's Claude Code
// transcripts, sends nothing anywhere and uses no tokens. Commands are reduced to a kind; their text is never returned.
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { CLAUDE_DIR } from './common.mjs';

const KINDS = [
  ['Kit gate', /\bgate\.mjs\b|\bgit ship\b/], ['Changed tests', /\btest-changed\.mjs\b/],
  ['Frappe tests', /\bbench\b.*\brun-(parallel-)?tests\b/], ['Rust tests', /\bcargo\s+(nextest|test)\b/], ['Rust checks', /\bcargo\s+(clippy|check|build|fmt)\b/],
  ['JavaScript tests', /\b(vitest|jest|playwright test)\b|\b(npm|pnpm|yarn|bun)\b[^;&|]*\b(test|gate)\b/], ['JavaScript checks', /\b(eslint|tsc)\b|\b(npm|pnpm|yarn|bun)\b[^;&|]*\b(lint|typecheck|build)\b/],
  ['Python tests', /\bpytest\b|\bunittest\b/], 
  ['Frappe migrate', /\bbench\b[^;&|]*\bmigrate\b/], ['Frappe new or restored site', /\bbench\b[^;&|]*\b(restore|new-site|reinstall)\b/], ['Frappe build', /\bbench\b[^;&|]*\bbuild\b/], ['Frappe backup', /\bbench\b[^;&|]*\bbackup\b/],
];
const TESTS = new Set(['Kit gate', 'Changed tests', 'Frappe tests', 'Rust tests', 'JavaScript tests', 'Python tests']);
export const kindOf = (c) => (KINDS.find(([, re]) => re.test(c)) || [])[0];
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
        open.set(x.id, { name: x.name, cmd: x.name === 'Bash' ? String(x.input?.command || '') : '', t });
      } else if (x.type === 'tool_result') {
        const u = open.get(x.tool_use_id); open.delete(x.tool_use_id);
        if (!u || t < since) continue;
        const text = typeof x.content === 'string' ? x.content : (x.content || []).map((y) => y.text || '').join(' ');
        const mins = Math.max(0, (t - u.t) / 60000);
        const why = /hook error/.test(text) && (text.match(/(?:Mithtech kit|Foreman): ([^\n]{5,160})/) || [])[1];
        if (why) { const k = why.replace(/ If this block is wrong.*/, '').replace(/(site|of|file) [\w./-]*[./][\w./-]*/g, '$1 …').replace(/^[\w./-]*[./][\w./-]* is/, '… is').trim(); const b = (acc.blocks[k] ||= { n: 0, projects: new Set() }); b.n++; b.projects.add(project); continue; }
        if (u.name === 'AskUserQuestion') { acc.questions.n++; acc.questions.mins.push(mins); if (mins > 10) acc.questions.long++; continue; }
        const kind = u.cmd && kindOf(u.cmd); if (!kind || mins > 180) continue;
        const r = (acc.runs[kind] ||= { n: 0, min: 0, long: 0, repeats: 0, repeatMin: 0, failed: 0 });
        r.n++; r.min += mins; if (mins > 5) r.long++; if (x.is_error) r.failed++;
        if (TESTS.has(kind)) { const same = u.cmd.replace(/\s+/g, ' '); if (!edited && same === lastTest) { r.repeats++; r.repeatMin += mins; } lastTest = same; edited = false; }
        acc.sessions.add(file);
      }
    }
  }
}
const median = (l) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };

export async function insights(days = 14) {
  const since = Date.now() - days * 864e5, acc = { blocks: {}, runs: {}, questions: { n: 0, mins: [], long: 0 }, tokens: { days: {}, projects: {} }, sessions: new Set() };
  seen.clear();
  const root = path.join(CLAUDE_DIR, 'projects'), files = [];
  const walk = (d, depth) => { let l = []; try { l = fs.readdirSync(d, { withFileTypes: true }); } catch { return; } for (const e of l) { const p = path.join(d, e.name); if (e.isDirectory()) { if (depth < 4) walk(p, depth + 1); } else if (e.name.endsWith('.jsonl') && fs.statSync(p).mtimeMs > since) files.push(p); } };
  walk(root, 0);
  for (const f of files) { try { await scanFile(f, since, acc); } catch { /* a file being written */ } }
  const round = (n) => Math.round(n * 10) / 10;
  const tok = (o) => Object.entries(o).map(([name, v]) => ({ name, ...v }));
  return { days, transcripts: files.length, sessions: acc.sessions.size, at: new Date().toISOString(),
    blocks: Object.entries(acc.blocks).map(([why, b]) => ({ why, n: b.n, projects: b.projects.size })).sort((a, b) => b.n - a.n),
    runs: Object.entries(acc.runs).map(([kind, r]) => ({ kind, ...r, min: round(r.min), repeatMin: round(r.repeatMin), avg: round(r.min / r.n) })).sort((a, b) => b.min - a.min),
    tokens: { days: tok(acc.tokens.days).sort((a, b) => (a.name < b.name ? -1 : 1)), projects: tok(acc.tokens.projects).sort((a, b) => b.out - a.out).slice(0, 10) },
    questions: { n: acc.questions.n, long: acc.questions.long, median: round(median(acc.questions.mins)), hours: round(acc.questions.mins.reduce((a, b) => a + b, 0) / 60) } };
}
