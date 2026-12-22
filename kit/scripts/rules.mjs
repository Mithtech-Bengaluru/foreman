#!/usr/bin/env node
// Generates RULES.md (for people, with each rule's reason and check), the global CLAUDE.md template, the rule
// and lesson blocks in the stack skills and each skill's reference.md (rare rules and all lessons, searched on
// demand) from kit/rules/*.md and kit/lessons/*.md, so they never disagree. `--check` exits 1 when anything is
// stale; `--strict` also fails on a check label that names no known hook or script.
// Editing commands (each one regenerates everything):
//   rules.mjs add <group> "<text>" [--why "<reason>"] [--check "<label>"] [--ref]   next free id in that group
//   rules.mjs edit <id> [--text ".."] [--why ".."] [--check ".."]   change a rule; an empty --why or --check removes it
//   rules.mjs rename <group> "<title>"   new title for a category; its id and file stay
//   rules.mjs move <id> <group>      new id in the target group; the old id goes to `was` and RETIRED.md
//   rules.mjs retire <id> "<reason>" removes the rule or lesson; its id stays reserved in RETIRED.md
//   rules.mjs show <id>              the rule, by current id, old id (`was`) or retired id
import fs from 'node:fs';
import path from 'node:path';
import { KIT, REPO, readText } from '../lib/common.mjs';
import { loadRules, saveGroup, RULES_DIR, LESSONS_DIR, lessonText, parse, citedRetired } from '../lib/rulesrc.mjs';

const argv = process.argv.slice(2);
const EDIT = ['add', 'edit', 'rename', 'move', 'retire', 'show'].includes(argv[0]); // `--check` after add is its label option
const check = !EDIT && argv.includes('--check'), strict = argv.includes('--strict');
const die = (m) => { console.error(m); process.exit(1); };
const opt = (k) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : undefined; };
let src;
try { src = loadRules(); } catch (e) { die(e.message); }
const RETIRED = path.join(RULES_DIR, 'RETIRED.md');
const retired = () => ({ ...Object.fromEntries((fs.existsSync(RETIRED) ? readText(RETIRED) : '').split('\n').map((l) => l.match(/^- ([A-Z]+\d+): (.*)$/)).filter(Boolean).map((m) => [m[1], m[2]])), ...newRetired });
// edits stay in memory until every check below passes, so a refused edit changes no file
const dirty = new Set(), newRetired = {}, done = [], lessonStacks = new Set();
const addRetired = (id, why) => { newRetired[id] = why; };
const saveGroups = (...gs) => gs.forEach((g) => dirty.add(g));
const find = (id) => { for (const g of src.groups) { const r = g.rules.find((x) => x.id === id); if (r) return { g, r }; } return null; };
const prefixOf = (g) => { const c = {}; for (const r of g.rules) { const p = r.id.replace(/\d+$/, ''); c[p] = (c[p] || 0) + 1; } return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0]; };
const nextId = (p) => { const re = new RegExp(`^${p}(\\d+)$`); const used = [...src.groups.flatMap((g) => g.rules.map((r) => r.id)), ...Object.keys(retired())]; const n = Math.max(0, ...used.map((i) => Number((i.match(re) || [])[1] || 0))) + 1; return `${p}${String(n).padStart(2, '0')}`; };
const cmd = argv[0];
if (cmd === 'show') {
  const id = argv[1] || die('usage: rules.mjs show <id>');
  const hit = find(id) || src.groups.flatMap((g) => g.rules.map((r) => ({ g, r }))).find(({ r }) => (r.was || []).includes(id));
  if (hit) { const { g, r } = hit; console.log(`${r.id} (${g.title}, kit/rules/${g.file})${r.id !== id ? ` was ${id}` : ''}\n${r.text}${r.why ? `\nwhy: ${r.why}` : ''}${r.check ? `\ncheck: ${r.check}` : ''}`); process.exit(0); }
  const l = src.lessons.find((x) => x.id === id);
  if (l) { console.log(`${l.id} (lesson, kit/lessons/${l.stack}.md)\n${l.text}`); process.exit(0); }
  const rt = retired()[id];
  die(rt ? `${id} is retired: ${rt}` : `no rule ${id}`);
}
if (['add', 'edit', 'rename', 'move', 'retire'].includes(cmd)) {
  if (cmd === 'add') {
    const [, gid, text] = argv;
    const g = src.groups.find((x) => x.id === gid) || die(`no group ${gid}; groups: ${src.groups.map((x) => x.id).join(' ')}`);
    if (!text) die('usage: rules.mjs add <group> "<text>"');
    const r = { id: nextId(prefixOf(g)), text };
    for (const k of ['why', 'check']) if (opt(k)) r[k] = opt(k);
    if (argv.includes('--ref')) r.ref = true;
    g.rules.push(r); saveGroups(g); done.push(`added ${r.id} to kit/rules/${g.file}`);
  } else if (cmd === 'edit') {
    const hit = find(argv[1]) || die(`no rule ${argv[1]}`);
    if (opt('text') !== undefined && !opt('text').trim()) die('a rule needs a text');
    for (const k of ['text', 'why', 'check']) { const v = opt(k); if (v === undefined) continue; if (v.trim()) hit.r[k] = v.trim().replace(/\s+/g, ' '); else delete hit.r[k]; }
    if (/^(#|- [a-z]+: )/.test(hit.r.text)) die('a rule text cannot start like a heading or a key line');
    saveGroups(hit.g); done.push(`changed ${hit.r.id} in kit/rules/${hit.g.file}`);
  } else if (cmd === 'rename') {
    const g = src.groups.find((x) => x.id === argv[1]) || die(`no group ${argv[1]}`), title = String(argv[2] || '').replace(/\s+/g, ' ').trim();
    if (!title) die('usage: rules.mjs rename <group> "<title>"');
    g.title = title; saveGroups(g); done.push(`renamed ${g.id} to ${title}`);
  } else if (cmd === 'move') {
    const [, id, gid] = argv;
    const hit = find(id) || die(`no rule ${id}`);
    const to = src.groups.find((x) => x.id === gid) || die(`no group ${gid}`);
    if (to === hit.g) die(`${id} is already in ${gid}`);
    hit.g.rules = hit.g.rules.filter((x) => x !== hit.r);
    const p = prefixOf(to) || id.replace(/\d+$/, '');
    if (p !== id.replace(/\d+$/, '')) { const nid = nextId(p); hit.r.was = [...(hit.r.was || []), id]; hit.r.id = nid; addRetired(id, `moved to ${nid}`); }
    to.rules.push(hit.r); saveGroups(hit.g, to); done.push(`moved ${id} to ${hit.r.id} in kit/rules/${to.file}`);
  } else {
    const [, id, why] = argv;
    if (!why) die('usage: rules.mjs retire <id> "<reason>"');
    const hit = find(id), les = !hit && (src.lessons || []).find((l) => l.id === id);
    if (!hit && !les) die(`no rule or lesson ${id}`);
    if (hit) { hit.g.rules = hit.g.rules.filter((x) => x !== hit.r); saveGroups(hit.g); } else { src.lessons = src.lessons.filter((l) => l !== les); lessonStacks.add(les.stack); }
    addRetired(id, why); done.push(`retired ${id}`);
  }
}
let stale = [];
const lessons = src.lessons || [];
const groupOf = Object.fromEntries(src.groups.map((g) => [g.id, g]));
const ids = [...src.groups.flatMap((g) => g.rules.map((r) => r.id)), ...lessons.map((l) => l.id)];
const dup = ids.find((id, i) => ids.indexOf(id) !== i);
if (dup) die(`duplicate id ${dup} in kit/rules or kit/lessons`);
const reused = ids.find((id) => retired()[id]);
if (reused) die(`${reused} is retired (kit/rules/RETIRED.md); give the rule a new id`);
const aliases = src.groups.flatMap((g) => g.rules.flatMap((r) => r.was || []));
const clash = aliases.find((a) => ids.includes(a) || aliases.indexOf(a) !== aliases.lastIndexOf(a));
if (clash) die(`old id ${clash} is listed in two places`);
for (const l of lessons) if (!groupOf[l.stack]?.skill) die(`lesson ${l.id}: stack "${l.stack}" has no skill group`);
// a check label names who enforces the rule; each part must start with a known hook, script or checker
const ENFORCERS = { guard: 'hooks/guard.mjs', 'minimax.mjs': 'scripts/minimax.mjs', 'route-guard': 'hooks/route-guard.mjs', 'session-start': 'hooks/session-start.mjs', 'settings deny': 'settings.kit.json', 'git ship': 'scripts/ship.mjs', 'consolidate skill': 'skills/consolidate/SKILL.md', dupcheck: 'dupcheck.mjs', 'review.mjs': 'review.mjs', 'gate.mjs': 'scripts/gate.mjs', 'test-changed.mjs': 'scripts/test-changed.mjs', 'slot.mjs': 'scripts/slot.mjs', 'health.mjs': 'scripts/health.mjs', 'worker.mjs': 'scripts/worker.mjs', 'programs.mjs': 'scripts/programs.mjs', 'ste.mjs': 'scripts/ste.mjs', 'check-changed.mjs': 'scripts/check-changed.mjs', 'ui-hint': 'hooks/ui-hint.mjs', 'ask-hint': 'hooks/ask-hint.mjs', 'offload hook': null };
const unknown = [];
for (const g of src.groups) for (const r of g.rules) if (r.check) for (const part of r.check.replace(/\([^)]*\)/g, '').split(';')) {
  const p = part.trim().toLowerCase(); if (!p) continue;
  const name = Object.keys(ENFORCERS).find((k) => p === k || p.startsWith(k + ' '));
  if (!name || (ENFORCERS[name] && !fs.existsSync(path.join(KIT, ENFORCERS[name])))) unknown.push(`${r.id}: "${part.trim()}"`);
}
if (unknown.length) { const m = `check labels with no known enforcer: ${unknown.join(', ')}`; if (strict) die(m); else if (cmd !== 'show') console.error(`warning: ${m}`); }

// report-only: a retired id still cited in kit/ points at a rule that is gone (citedRetired is in lib/rulesrc.mjs)
if (check) {
  const skip = (f) => /(^|\/)(node_modules|\.git|tests)\//.test(f) || /RETIRED\.md$/.test(f) || /kit\/rules\/[^/]*\.md$/.test(f) || /\/(reference|CHANGELOG)\.md$/.test(f);
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'node_modules' || e.name === '.git' ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)]));
  const files = walk(KIT).filter((f) => /\.(md|mjs|json|js)$/.test(f) && !skip(f.split(path.sep).join('/'))).map((f) => [path.relative(path.dirname(KIT), f), readText(f)]);
  const hits = citedRetired(files, Object.keys(retired()));
  if (hits.length) console.error(`note: retired ids still cited in kit/ (report only): ${hits.slice(0, 20).join('; ')}${hits.length > 20 ? ` ... ${hits.length - 20} more` : ''}`);
}

const md = [
  '# Mithtech development rules',
  '',
  'The rules every Mithtech developer follows, with or without Claude, grouped by concept. Each rule has a fixed id.',
  'Sections without a skill apply to every session (the global CLAUDE.md); each stack section loads with its skill.',
  'Generated from `kit/rules/*.md` by `node kit/scripts/rules.mjs`; edit those files (or use its add, move and retire commands), not this one.',
];
const always = src.groups.filter((g) => !g.skill), stacks = src.groups.filter((g) => g.skill);
const line = (r) => `- ${r.id}: ${r.text}${r.why ? ` *Why: ${r.why}*` : ''}${r.check ? ` *Enforced by: ${r.check}.*` : ''}${r.ref ? ' *(reference)*' : ''}`;
for (const g of always) { md.push('', `## ${g.title}`); for (const r of g.rules) md.push(line(r)); }
for (const g of stacks) { md.push('', `## ${g.title} (skill ${g.skill})`); for (const r of g.rules) md.push(line(r)); }
md.push('', `Lessons and gotchas (${lessons.length}): \`kit/lessons/*.md\`, shown in each stack skill.`);
const rulesMd = md.join('\n') + '\n';
const lines = rulesMd.split('\n').length;
if (lines > 150) die(`RULES.md would be ${lines} lines (limit 150). Merge rules first.`);

// Global CLAUDE.md template: only the rules for every session, one line per concept.
// install.mjs fills {{VERSION}}, {{KIT}} and <coding root>.
const tpl = ['# Foreman v{{VERSION}}: rules for every session. `<kit>` = {{KIT}}. Reasons and checks: <kit>/../RULES.md.'];
const MAX_GLOBAL = 20, MAX_GLOBAL_WORDS = 750;
const nGlobal = always.reduce((n, g) => n + g.rules.length, 0);
if (nGlobal > MAX_GLOBAL) die(`${nGlobal} global rules (limit ${MAX_GLOBAL}). Merge rules first.`);
for (const g of always) tpl.push(`- ${g.title.toUpperCase()}: ${g.rules.map((r) => `${r.id} ${r.text}`).join(' ')}`);
const words = tpl.join(' ').split(/\s+/).length;
if (words > MAX_GLOBAL_WORDS) die(`the global rules have ${words} words (limit ${MAX_GLOBAL_WORDS}); every session loads them. Shorten a rule or move it to a skill.`);
// every check passed: save the edited sources, then the generated files
for (const g of dirty) saveGroup(g);
for (const st of lessonStacks) { const f = path.join(LESSONS_DIR, `${st}.md`); fs.writeFileSync(f, lessonText(st, parse(readText(f), f).title, src.lessons.filter((l) => l.stack === st))); }
for (const [id, why] of Object.entries(newRetired)) fs.appendFileSync(RETIRED, `- ${id}: ${why}\n`);
for (const m of done) console.log(m);
write(path.join(REPO, 'RULES.md'), rulesMd);
write(path.join(KIT, 'templates', 'global-CLAUDE.md'), tpl.join('\n') + '\n');

for (const g of src.groups.filter((x) => x.skill)) {
  const f = path.join(KIT, 'skills', g.skill, 'SKILL.md');
  let text = readText(f);
  // always-on: core rules; rare rules and all lessons go to reference.md, searched on demand
  const core = g.rules.filter((r) => !r.ref), rare = g.rules.filter((r) => r.ref);
  const ls = lessons.filter((l) => l.stack === g.id);
  const more = rare.length ? [{ id: 'More', text: `${rare.length} rare rules in \`reference.md\` in this skill folder (${rare.map((r) => r.id).join(', ')}). Read it when the task touches them.` }] : [];
  const search = ls.length ? [{ id: 'Search', text: `before you build and when something fails, search the ${ls.length === 1 ? 'one lesson' : `${ls.length} lessons`} by topic: \`rg -i '<topic>' <kit>/skills/${g.skill}/reference.md\`.` }] : [];
  text = block(text, `kit-rules:${g.id}`, [...core, ...more], f);
  text = block(text, `kit-lessons:${g.id}`, search, f);
  write(f, text);
  const refFile = path.join(KIT, 'skills', g.skill, 'reference.md');
  if (rare.length || ls.length) {
    const out = [`# ${g.skill}: reference`, '', 'Rare rules and lessons. Generated from `kit/rules/` and `kit/lessons/`; edit those files, not this one.'];
    if (rare.length) out.push('', '## Rules', ...rare.map((r) => `- ${r.id}: ${r.text}`));
    if (ls.length) out.push('', '## Lessons', ...ls.map((r) => `- ${r.id}: ${r.text}`));
    write(refFile, out.join('\n') + '\n');
  } else if (fs.existsSync(refFile)) { if (check) stale.push(path.relative(REPO, refFile)); else fs.rmSync(refFile); }
}

function block(text, tag, rules, f) {
  const start = `<!-- ${tag}:start -->`, end = `<!-- ${tag}:end -->`;
  const i = text.indexOf(start), j = text.indexOf(end);
  if (i < 0 || j < 0) die(`missing ${tag} markers in ${f}`);
  const body = rules.map((r) => `- ${r.id}: ${r.text}`).join('\n');
  return text.slice(0, i + start.length) + '\n' + (body ? body + '\n' : '') + text.slice(j);
}

function write(f, content) {
  if (readText(f) === content) return;
  if (check) { stale.push(path.relative(REPO, f)); return; }
  fs.writeFileSync(f, content);
  console.log(`wrote ${path.relative(REPO, f)}`);
}
if (check && stale.length) { console.error(`stale: ${stale.join(', ')} (run node kit/scripts/rules.mjs)`); process.exit(1); }
