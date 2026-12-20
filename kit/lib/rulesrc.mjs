// Rule and lesson sources: kit/rules/<NN>-<group>.md (one group per file, file order = group order) and
// kit/lessons/<stack>.md. Plain Markdown, no dependency. Format of a group file:
//   # <title>
//   - group: <id>
//   - skill: <skill name, or none>
//   - purpose: <one line for people; shown in Foreman, never loaded by Claude>
//
//   ## <rule id>
//   <rule text; several lines are joined with one space>
//   - title: <short name for people; shown in Foreman, never loaded by Claude>
//   - why: <reason>
//   - check: <hook, script or checker>
//   - ref: true
// A lesson file is the same with `- stack: <id>` at the top and `- source:` / `- added:` under each lesson.
import fs from 'node:fs';
import path from 'node:path';
import { KIT } from './common.mjs';

export const RULES_DIR = path.join(KIT, 'rules');
export const LESSONS_DIR = path.join(KIT, 'lessons');
export const RULE_KEYS = ['title', 'why', 'check', 'ref', 'was'];
export const LESSON_KEYS = ['source', 'added'];

// parse one file into { title, meta, items: [{ id, text, ...keys }] }
export function parse(text, file = 'file') {
  const out = { title: '', meta: {}, items: [] };
  let cur = null;
  const fail = (n, m) => { throw new Error(`${file}:${n + 1}: ${m}`); };
  for (const [n, raw] of text.split('\n').entries()) {
    const l = raw.trimEnd();
    if (!l.trim()) continue;
    if (l.startsWith('# ')) { if (out.title || cur) fail(n, 'second title'); out.title = l.slice(2).trim(); continue; }
    if (l.startsWith('## ')) { cur = { id: l.slice(3).trim() }; out.items.push(cur); continue; }
    const kv = l.match(/^- ([a-z]+): (.*)$/);
    if (kv) {
      const [, k, v] = kv;
      if (!cur) { out.meta[k] = v.trim(); continue; }
      if (cur[k] !== undefined) fail(n, `duplicate ${k} in ${cur.id}`);
      cur[k] = k === 'ref' ? v.trim() === 'true' : k === 'was' ? v.split(',').map((s) => s.trim()).filter(Boolean) : v.trim();
      continue;
    }
    if (!cur) fail(n, 'text before the first ## id');
    if (Object.keys(cur).some((k) => k !== 'id' && k !== 'text')) fail(n, `text after the keys of ${cur.id}`);
    cur.text = cur.text ? `${cur.text} ${l.trim()}` : l.trim();
  }
  for (const it of out.items) if (!it.text) throw new Error(`${file}: ${it.id} has no text`);
  return out;
}

// serialize back; parse(serialize(x)) deep-equals x
export function serialize({ title, meta, items }, keys) {
  const out = [`# ${title}`, ...Object.entries(meta).map(([k, v]) => `- ${k}: ${v}`)];
  for (const it of items) {
    out.push('', `## ${it.id}`, it.text);
    for (const k of keys) if (it[k] !== undefined && it[k] !== false) out.push(`- ${k}: ${Array.isArray(it[k]) ? it[k].join(', ') : it[k]}`);
  }
  return out.join('\n') + '\n';
}

const mdFiles = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.md') && !/^[A-Z]/.test(f)).sort() : []);

// same shape as the old kit/rules.json: { groups: [{ id, title, skill, rules }], lessons: [...] }
export function loadRules() {
  const groups = mdFiles(RULES_DIR).map((f) => {
    const p = parse(fs.readFileSync(path.join(RULES_DIR, f), 'utf8'), `kit/rules/${f}`);
    if (!p.meta.group) throw new Error(`kit/rules/${f}: missing "- group:" line`);
    const skill = !p.meta.skill || p.meta.skill === 'none' ? null : p.meta.skill;
    return { id: p.meta.group, title: p.title, skill, ...(p.meta.purpose ? { purpose: p.meta.purpose } : {}), rules: p.items, file: f };
  });
  const lessons = mdFiles(LESSONS_DIR).flatMap((f) => {
    const p = parse(fs.readFileSync(path.join(LESSONS_DIR, f), 'utf8'), `kit/lessons/${f}`);
    return p.items.map(({ id, text, ...rest }) => ({ id, stack: p.meta.stack, text, ...rest }));
  });
  return { groups, lessons };
}

export function groupText(g) {
  return serialize({ title: g.title, meta: { group: g.id, skill: g.skill || 'none', ...(g.purpose ? { purpose: g.purpose } : {}) }, items: g.rules.map(({ id, text, ...r }) => ({ id, text, ...r })) }, RULE_KEYS);
}

export function lessonText(stack, title, lessons) {
  return serialize({ title, meta: { stack }, items: lessons.map(({ id, text, source, added }) => ({ id, text, source, added })) }, LESSON_KEYS);
}

export function saveGroup(g) { fs.writeFileSync(path.join(RULES_DIR, g.file), groupText(g)); }

// write every stack's lessons; keeps each file's title
export function saveLessons(lessons) {
  const stacks = [...new Set(lessons.map((l) => l.stack))];
  for (const s of stacks) {
    const f = path.join(LESSONS_DIR, `${s}.md`);
    const title = fs.existsSync(f) ? parse(fs.readFileSync(f, 'utf8'), f).title : `Lessons: ${s}`;
    fs.writeFileSync(f, lessonText(s, title, lessons.filter((l) => l.stack === s)));
  }
}

// [file, text] pairs -> "file: ID" for each retired id the text still names (report only)
export function citedRetired(files, retiredIds) {
  const out = [];
  for (const [f, text] of files) for (const id of retiredIds) if (new RegExp(`\\b${id}\\b`).test(text)) out.push(`${f}: ${id}`);
  return out;
}
