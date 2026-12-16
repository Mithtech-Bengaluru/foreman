// A small index of what sessions used, per project and day: skills, commands, agents, MCP servers, lessons cited,
// questions, guard blocks and runs. It reads only the part of each session record that is new since the last run,
// keeps 90 days, and stays on this computer. No hooks, no tokens. Commands are reduced to a kind; no text is kept.
import fs from 'node:fs';
import path from 'node:path';
import { codingRoots } from './folders.mjs';
import { CLAUDE_DIR, HOME, readJSON, writeJSON } from './common.mjs';
import { kindOf } from './insights.mjs';

export const INDEX = () => path.join(CLAUDE_DIR, 'foreman', 'usage-index.json');
const KEEP_DAYS = 90, CHUNK = 64 << 20;
const LESSON = /\b(?:EG|FG|MG|NG|OG|RG|UG)\d\d\b/g;

const empty = () => ({ v: 2, files: {}, seen: [], open: {}, days: {}, last: {} });
const bucket = (ix, day, project) => ((ix.days[day] ||= {})[project] ||= { skill: {}, cmd: {}, agent: {}, mcp: {}, lesson: {}, q: { n: 0, mins: 0, long: 0 }, qh: {}, block: {}, run: {} });
const inc = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };

export function projectName(cwd, root = codingRoots()) {
  if (!cwd) return '(unknown)';
  const r = [].concat(root || []).map((x) => path.resolve(x)).find((x) => cwd === x || cwd.startsWith(x + path.sep));
  if (r) return cwd === r ? '(coding folder)' : cwd.slice(r.length + 1).split(path.sep).slice(0, 3).join('/');
  return cwd.startsWith(HOME + path.sep) ? `~${cwd.slice(HOME.length)}` : cwd;
}

function line(ix, l, st, seen, root) {
  let d; try { d = JSON.parse(l); } catch { return; }
  if (d.cwd && !st.cwd) st.cwd = d.cwd;
  const t = d.timestamp, day = t?.slice(0, 10); if (!day) return;
  const b = bucket(ix, day, projectName(st.cwd, root)), c = d.message?.content, use = (k, raw) => { const n = raw.replace(/^mithtech:/, 'foreman:'); inc(b[k], n); const key = `${k}:${n}`; if (!ix.last[key] || ix.last[key] < t) ix.last[key] = t; };
  if (d.type === 'user' && typeof c === 'string') { const m = c.match(/<command-name>\/?([^<\s]+)<\/command-name>/); if (m) use('cmd', m[1]); }
  if (!Array.isArray(c)) return;
  for (const x of c) {
    if (x.type === 'text' && d.type === 'assistant' && x.text) for (const id of new Set(x.text.match(LESSON) || [])) use('lesson', id);
    if (x.type === 'text' && d.type === 'user' && x.text) { const m = x.text.match(/<command-name>\/?([^<\s]+)<\/command-name>/); if (m) use('cmd', m[1]); }
    if (x.type === 'tool_use') {
      if (seen.has(x.id)) continue; seen.add(x.id);
      if (x.name === 'Skill' && x.input?.skill) use('skill', x.input.skill);
      else if ((x.name === 'Task' || x.name === 'Agent') && x.input?.subagent_type) use('agent', x.input.subagent_type);
      else if (x.name.startsWith('mcp__')) use('mcp', x.name.split('__')[1]);
      const cmd = x.name === 'Bash' ? String(x.input?.command || '') : '', kind = /reference\.md|kit\/lessons\//.test(cmd) ? 'lessons' : cmd ? kindOf(cmd) : x.name === 'AskUserQuestion' ? 'question' : '';
      if (kind) ix.open[x.id] = { k: kind, t, h: kind === 'question' ? String(x.input?.questions?.[0]?.header || '').slice(0, 40) : '' };
    } else if (x.type === 'tool_result') {
      const text = typeof x.content === 'string' ? x.content : (x.content || []).map((y) => y.text || '').join(' ');
      const why = /hook error/.test(text) && (text.match(/(?:Mithtech kit|Foreman): ([^\n]{5,160})/) || [])[1];
      if (why) inc(b.block, why.replace(/ If this block is wrong.*/, '').replace(/(site|of|file) [\w./-]*[./][\w./-]*/g, '$1 …').trim());
      const o = ix.open[x.tool_use_id]; if (!o) continue; delete ix.open[x.tool_use_id];
      const mins = Math.max(0, (Date.parse(t) - Date.parse(o.t)) / 6e4); if (mins > 24 * 60) continue;
      if (o.k === 'lessons') { for (const id of new Set(text.match(LESSON) || [])) use('lesson', id); continue; } // a lesson search: the lessons it returned
      if (o.k === 'question') { b.q.n++; b.q.mins += mins; if (mins > 10) b.q.long++; if (o.h) inc(b.qh, o.h); continue; }
      if (mins > 180) continue;
      const r = (b.run[o.k] ||= { n: 0, min: 0, failed: 0 }); r.n++; r.min += mins; if (x.is_error) r.failed++;
    }
  }
}

/** Bring the index up to date: only new bytes of each session record are read. Returns the index. */
export function update({ dir = path.join(CLAUDE_DIR, 'projects'), file = INDEX(), root = codingRoots() } = {}) {
  const ix = readJSON(file, null)?.v === 2 ? readJSON(file) : empty(), seen = new Set(ix.seen), since = Date.now() - KEEP_DAYS * 864e5;
  let ds = []; try { ds = fs.readdirSync(dir); } catch { /* no records */ }
  for (const d of ds) {
    let fl = []; try { fl = fs.readdirSync(path.join(dir, d)); } catch { continue; }
    for (const f of fl.filter((x) => x.endsWith('.jsonl'))) {
      const p = path.join(dir, d, f); let s; try { s = fs.statSync(p); } catch { continue; }
      const st = (ix.files[p] ||= { off: 0, cwd: '' });
      if (s.size < st.off) { st.off = 0; st.cwd = ''; } // a rewritten file: read it again
      if (s.size === st.off || s.mtimeMs < since) { st.off = Math.max(st.off, s.mtimeMs < since ? s.size : st.off); continue; }
      const fd = fs.openSync(p, 'r');
      try {
        while (st.off < s.size) {
          const len = Math.min(CHUNK, s.size - st.off), buf = Buffer.alloc(len); fs.readSync(fd, buf, 0, len, st.off);
          const end = buf.lastIndexOf(10); if (end < 0) break; // a line still being written waits for the next run
          for (const l of buf.subarray(0, end).toString('utf8').split('\n')) if (/tool_use|tool_result|command-name|"cwd"|"text"/.test(l)) line(ix, l, st, seen, root);
          st.off += end + 1;
        }
      } finally { fs.closeSync(fd); }
    }
  }
  const cut = new Date(since).toISOString().slice(0, 10);
  for (const day of Object.keys(ix.days)) if (day < cut) delete ix.days[day];
  for (const [k, v] of Object.entries(ix.open)) if (v.t < cut) delete ix.open[k];
  ix.seen = [...seen].slice(-200000); ix.at = new Date().toISOString();
  writeJSON(file, ix);
  return ix;
}

/** Sum the index over the last `days`, for one project or all. */
export function summary(ix, { days = 14, project = '' } = {}) {
  const cut = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10), s = { skill: {}, cmd: {}, agent: {}, mcp: {}, lesson: {}, q: { n: 0, mins: 0, long: 0 }, qh: {}, block: {}, run: {}, projects: {} };
  for (const [day, ps] of Object.entries(ix.days)) if (day >= cut) for (const [p, b] of Object.entries(ps)) {
    if (project && p !== project) continue; s.projects[p] = (s.projects[p] || 0) + 1;
    for (const k of ['skill', 'cmd', 'agent', 'mcp', 'lesson', 'qh', 'block']) for (const [n, v] of Object.entries(b[k])) inc(s[k], n, v);
    s.q.n += b.q.n; s.q.mins += b.q.mins; s.q.long += b.q.long;
    for (const [k, r] of Object.entries(b.run)) { const x = (s.run[k] ||= { n: 0, min: 0, failed: 0 }); x.n += r.n; x.min += r.min; x.failed += r.failed; }
  }
  return s;
}

/** Per day for one measure, for the week before and after a date. */
export function around(ix, date, project = '') {
  const d0 = Date.parse(date), pick = (from, to) => { const o = { runs: {}, q: 0, qmins: 0, blocks: 0 }; for (const [day, ps] of Object.entries(ix.days)) { const t = Date.parse(day); if (t < from || t >= to) continue; for (const [p, b] of Object.entries(ps)) { if (project && p !== project) continue; o.q += b.q.n; o.qmins += b.q.mins; o.blocks += Object.values(b.block).reduce((a, c) => a + c, 0); for (const [k, r] of Object.entries(b.run)) { const x = (o.runs[k] ||= { n: 0, min: 0 }); x.n += r.n; x.min += r.min; } } } return o; };
  return { before: pick(d0 - 7 * 864e5, d0), after: pick(d0, d0 + 7 * 864e5), complete: Date.now() > d0 + 7 * 864e5 };
}
