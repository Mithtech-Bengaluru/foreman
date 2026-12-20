// The instruction sets for Foreman's Read view: every kit instruction, grouped for a person who reads a whole set.
// Read only. A rule's `title` and a group's `purpose` come from kit/rules/*.md; Claude never loads them.
// The "you checked it" marks stay on this computer: ~/.claude/foreman/checked.json
import fs from 'node:fs';
import path from 'node:path';
import { CLAUDE_DIR, readJSON, readText, writeJSON } from './common.mjs';
import { hash } from './inventory.mjs';
import { parse } from './rulesrc.mjs';
import { problems as steProblems } from '../scripts/ste.mjs';

export const GROUPS = [
  { id: 'always', name: 'Always on', about: 'Claude reads these in every session' },
  { id: 'work', name: 'For one kind of work', about: 'read only when the task needs them' },
  { id: 'program', name: 'What stops Claude by itself', about: 'programs, not text' },
  { id: 'lesson', name: 'Lessons', about: 'past mistakes, searched by topic' },
  { id: 'helper', name: 'Helpers', about: 'files Claude opens for one job' },
];
const CHECKED = path.join(CLAUDE_DIR, 'foreman', 'checked.json');

// split a text into sentences; a full stop inside `code` does not end one
export function split(text) {
  const code = [], t = String(text || '').replace(/`[^`]*`/g, (m) => `\u0001${code.push(m) - 1}\u0002`);
  return t.split(/(?<=[.?!])\s+(?=[A-Z0-9"(\u0001])/).map((s) => s.replace(/\u0001(\d+)\u0002/g, (_, i) => code[i]).trim()).filter(Boolean);
}
const tooLong = (s) => steProblems(s.replace(/`[^`]*`/g, 'X')).some((p) => /words \(max/.test(p));
const item = (key, title, bullets, o = {}) => ({ key, title, bullets, why: o.why || '', by: o.by || '', long: bullets.filter(tooLong).length, text: o.text ?? [title, ...bullets].join('\n') });
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const front = (t, k) => (t.match(/^---\n([\s\S]*?)\n---/)?.[1].match(new RegExp(`^${k}: *(.+)$`, 'm')) || [])[1]?.replace(/^["']|["']$/g, '') || '';
const files = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)); } catch { return []; } };
// a check that a person must start does not count as "a program makes sure"
const byProgram = (c) => c.split(';').some((x) => x.trim() && !/by hand/i.test(x));

// kit: the kit folder to read. Returns sets in reading order; a file that cannot be read is a set with `error`.
export function buildSets(kit) {
  const out = [], rel = (f) => path.relative(path.dirname(kit), f).split(path.sep).join('/');
  const add = (group, id, name, purpose, items, o = {}) => out.push({ id, group, name, purpose, file: o.file || '', items, checked: o.all ? items.length : items.filter((i) => i.by && byProgram(i.by)).length, hash: hash(items.map((i) => `${i.key}\n${i.text}`).join('\n\n')) });
  const tried = (group, file, name, f) => { try { f(); } catch (e) { out.push({ id: `error:${rel(file)}`, group, name, file: rel(file), error: e.message, items: [] }); } };

  for (const e of files(path.join(kit, 'rules'))) if (/^\d.*\.md$/.test(e.name)) {
    const f = path.join(kit, 'rules', e.name);
    tried('work', f, e.name, () => { const p = parse(readText(f), e.name); if (!p.title || !p.items.length) throw new Error('no title or no rules');
      add(!p.meta.skill || p.meta.skill === 'none' ? 'always' : 'work', `rules:${p.meta.group}`, p.title, p.meta.purpose || '', p.items.map((r) => item(r.id, r.title || split(r.text)[0], r.title ? split(r.text) : split(r.text).slice(1), { why: r.why, by: r.check, text: r.text })), { file: rel(f) }); });
  }

  const gf = path.join(kit, 'hooks', 'guard-rules.json');
  tried('program', gf, 'Guard', () => {
    const g = JSON.parse(readText(gf)), whys = (...k) => [...new Set(k.flatMap((x) => g[x] || []).map((x) => x.why).filter(Boolean))].map(cap);
    add('program', 'program:guard', 'Guard', 'Blocks or asks before a risky command or file.', [item('blocked', 'Always blocked', whys('secretPaths', 'secretRaw', 'gitPushRaw')), item('asks', 'Asks you first', whys('bashAsk'))].filter((i) => i.bullets.length), { file: rel(gf), all: true });
  });
  const hooks = [];
  for (const e of files(path.join(kit, 'hooks'))) if (e.name.endsWith('.mjs') && e.name !== 'guard.mjs') {
    const head = []; for (const l of readText(path.join(kit, 'hooks', e.name)).split('\n').slice(1)) { if (!l.startsWith('// ')) break; head.push(l.slice(3).trim()); }
    hooks.push(item(e.name, cap(e.name.replace('.mjs', '').replaceAll('-', ' ')), split(head.join(' ')).slice(0, 3)));
  }
  if (hooks.length) add('program', 'program:hooks', 'Other hooks', 'Small programs that run at a session start or before a tool.', hooks, { file: rel(path.join(kit, 'hooks')), all: true });
  const sf = path.join(kit, 'settings.kit.json');
  tried('program', sf, 'Claude settings', () => {
    const s = JSON.parse(readText(sf)), p = s.permissions || s;
    add('program', 'program:settings', 'Claude settings', 'Commands and files that Claude Code itself refuses, asks about or allows.', [['deny', 'Always blocked'], ['ask', 'Asks you first'], ['allow', 'Runs without asking']].filter(([k]) => p[k]?.length).map(([k, n]) => { const i = item(k, n, p[k]); i.long = 0; return i; }), { file: rel(sf), all: true });
  });

  for (const e of files(path.join(kit, 'lessons'))) if (/^[a-z].*\.md$/.test(e.name)) {
    const f = path.join(kit, 'lessons', e.name);
    tried('lesson', f, e.name, () => { const p = parse(readText(f), e.name), name = p.title.replace(/^Lessons: /, ''); if (!p.title) throw new Error('no title');
      add('lesson', `lessons:${p.meta.stack}`, name, `Past mistakes with ${name.replace(/ \(.*\)$/, '')}, and how to avoid them.`, p.items.map((l) => { const [first, ...rest] = split(l.text), i = item(l.id, first, rest, { text: l.text }); if (tooLong(first)) i.long++; return i; }), { file: rel(f) }); });
  }

  const skill = (own) => files(path.join(kit, 'skills')).flatMap((e) => { const t = readText(path.join(kit, 'skills', e.name, 'SKILL.md')); return t && /disable-model-invocation: true/.test(t) === own ? [item(e.name, own ? `/foreman:${e.name}` : e.name, split(front(t, 'description')))] : []; });
  const md = (dir, f) => files(path.join(kit, dir)).filter((e) => e.isFile() && e.name !== 'global-CLAUDE.md').map((e) => f(e.name, readText(path.join(kit, dir, e.name))));
  const h1 = (t) => (t.match(/^# (.+)$/m) || [])[1] || '';
  for (const [id, name, purpose, items] of [
    ['skills', 'Skills', 'A guide that Claude loads for one kind of work.', skill(false)],
    ['commands', 'Commands', 'Skills that only you can start.', skill(true)],
    ['agents', 'Agents', 'Helpers that do one job for the main session.', md('agents', (n, t) => item(n, n.replace('.md', ''), split(front(t, 'description'))))],
    ['patterns', 'Recipes', 'Fixed steps for small jobs that come back often.', md('patterns', (n, t) => item(n, h1(t).replace(/^Pattern: /, '') || n, split((t.match(/^Use when: *(.+)$/m) || [])[1] || '')))],
    ['templates', 'Templates', 'Empty forms that Claude fills for a project or a plan.', md('templates', (n) => item(n, n, []))],
  ]) if (items.length) add('helper', `helpers:${id}`, name, purpose, items, { file: rel(path.join(kit, id === 'commands' ? 'skills' : id)) });
  return out;
}

// the sets with your marks: state is not, checked or changed; `was` holds the old texts of changed items
export function sets(kit) {
  const marks = readJSON(CHECKED, {});
  const list = buildSets(kit).map((s) => {
    const m = marks[s.id]; if (!m || s.error) return { ...s, state: 'not' };
    if (m.hash === s.hash) return { ...s, state: 'checked', at: m.at };
    const now = new Map(s.items.map((i) => [i.key, i.text])), was = m.items || {};
    const diff = [...new Set([...Object.keys(was), ...now.keys()])].filter((k) => was[k] !== now.get(k)).map((k) => ({ key: k, old: was[k] || '', now: now.get(k) || '' }));
    return { ...s, state: 'changed', at: m.at, diff };
  });
  return { groups: GROUPS, sets: list };
}

// base: the hash the page showed, so a text you did not see is never marked
export function markSet(kit, { id, on, base }) {
  const s = buildSets(kit).find((x) => x.id === id && !x.error); if (!s) throw new Error('This set is gone. Press Refresh.');
  const marks = readJSON(CHECKED, {});
  if (on) { if (s.hash !== base) throw new Error('The set changed since you opened it. Press Refresh and read it again.'); marks[id] = { at: new Date().toISOString(), hash: s.hash, items: Object.fromEntries(s.items.map((i) => [i.key, i.text])) }; } else delete marks[id];
  fs.mkdirSync(path.dirname(CHECKED), { recursive: true }); writeJSON(CHECKED, marks); return { ok: true };
}
