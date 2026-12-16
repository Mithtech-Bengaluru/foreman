// What Claude reads in one project: at the session start, and added for one kind of task. Worked out from the files
// alone (path globs, the skill a stack loads, the files on the path); no tokens. Tokens are estimated as words x 1.35.
import fs from 'node:fs';
import path from 'node:path';
import { KIT, HOME, CLAUDE_DIR, exists, readText, readJSON, git, globToRegex, localConfig } from './common.mjs';
import { words } from './inventory.mjs';

export const tokens = (w) => Math.round(w * 1.35);
const KS = '<!-- foreman:start -->', KE = '<!-- foreman:end -->';
const desc = (f) => (readText(f).match(/^description:\s*(.*)$/m) || [, ''])[1];

// the stack skill, as the session-start hook picks it
export function stackSkill(dir) {
  const has = (f) => exists(path.join(dir, f)), pkg = readText(path.join(dir, 'package.json'));
  if ((has('apps') && has('sites')) || has('hooks.py') || fs.readdirSync(dir).some((x) => exists(path.join(dir, x, 'hooks.py')))) return 'frappe-dev';
  if (/@medusajs\//.test(pkg)) return 'medusa-dev'; if (/"next"/.test(pkg) || pkg) return 'nextjs-js'; if (has('Cargo.toml')) return 'rust-dev';
  return 'other-stack';
}
export const TASKS = {
  'Frappe feature (DocType change)': { skills: ['frappe-dev', 'enterprise-core'], files: ['x/x/doctype/x/x.json', 'x/x/doctype/x/x.py'] },
  'Screen change': { skills: ['ui'], files: ['src/app/page.tsx', 'src/components/x.tsx', 'x/public/x.css'] },
  'Bug fix': { skills: ['$stack'], files: [] },
  'Money, permissions or data': { skills: ['$stack', 'enterprise-core'], files: [] },
  'Push to main': { skills: [], files: [], note: 'Nothing more is read. The guard and rules E06 and E07 apply.' },
};

// path rules of a project: .claude/rules/*.md, with their globs (`paths:` in the front matter)
export function pathRules(dir) {
  const d = path.join(dir, '.claude', 'rules'); let l = []; try { l = fs.readdirSync(d).filter((x) => x.endsWith('.md')); } catch { return []; }
  return l.map((f) => { const t = readText(path.join(d, f)), fm = (t.match(/^---\n([\s\S]*?)\n---/) || [, ''])[1], globs = [...fm.matchAll(/^\s*-\s*["']?([^"'\n]+)["']?\s*$/gm)].map((m) => m[1]).concat((fm.match(/^paths:\s*["']?([^"'\n[]+)["']?\s*$/m) || []).slice(1)); return { name: f, file: path.join(d, f), globs, words: words(t) }; });
}
/** Files of the project a glob matches (tracked files only), up to max. */
export function matchFiles(dir, globs, max = 20) {
  const res = globs.map((g) => globToRegex(g)), out = []; let n = 0;
  for (const f of git(dir, 'ls-files').out.split('\n').filter(Boolean)) if (res.some((r) => r.test(f))) { n++; if (out.length < max) out.push(f); }
  return { n, files: out };
}

/** { start: [{ name, source, words, tokens, why }], task: [...], total, split } for a project folder and a task. */
export function reads(dir, task = 'Bug fix', cfg = localConfig()) {
  const start = [], add = (list, name, source, text, why) => { const w = typeof text === 'number' ? text : words(text || ''); if (w) list.push({ name, source, words: w, tokens: tokens(w), why }); };
  const g = readText(path.join(CLAUDE_DIR, 'CLAUDE.md')), i = g.indexOf(KS), j = g.indexOf(KE);
  add(start, 'Kit global rules', 'kit', i >= 0 && j > i ? g.slice(i, j) : '', 'Every session');
  add(start, 'Your global instructions', 'computer', i >= 0 && j > i ? g.slice(0, i) + g.slice(j + KE.length) : g, 'Every session');
  // CLAUDE.md files on the way from the top folder to the project, as Claude Code reads them
  const chain = []; for (let d = dir; ; d = path.dirname(d)) { chain.unshift(d); if (path.dirname(d) === d || d === HOME) break; }
  for (const d of chain) for (const f of ['CLAUDE.md', 'CLAUDE.local.md', '.claude/CLAUDE.md']) { const p = path.join(d, f); if (exists(p)) add(start, path.relative(cfg.codingRoot || HOME, p).split(path.sep).join('/') || f, cfg.codingRoot && d.startsWith(path.resolve(cfg.codingRoot) + path.sep) ? 'project' : 'computer', readText(p), d === dir ? 'In this project' : 'A folder above it'); }
  const mem = path.join(CLAUDE_DIR, 'projects', dir.replace(/[^A-Za-z0-9]/g, '-'), 'memory', 'MEMORY.md');
  if (exists(mem)) add(start, 'Memory index', 'project', readText(mem).split('\n').slice(0, 200).join('\n'), 'In this project');
  if (exists(path.join(dir, 'STATUS.md'))) add(start, 'STATUS.md (session start)', 'project', readText(path.join(dir, 'STATUS.md')).split('\n').slice(0, 40).join('\n'), 'The kit prints it');
  // every skill's name and description sits in the context, used or not
  let kitSk = 0, otherSk = 0;
  for (const d of fs.readdirSync(path.join(KIT, 'skills'))) kitSk += words(desc(path.join(KIT, 'skills', d, 'SKILL.md')));
  for (const d of (() => { try { return fs.readdirSync(path.join(CLAUDE_DIR, 'skills')); } catch { return []; } })()) otherSk += words(desc(path.join(CLAUDE_DIR, 'skills', d, 'SKILL.md')));
  for (const [n, v] of Object.entries(readJSON(path.join(CLAUDE_DIR, 'plugins', 'installed_plugins.json'), {}).plugins || {})) { const r = v[0]?.installPath; if (!r || /^(foreman@|mithtech@mithtech-kit$)/.test(n)) continue; try { for (const d of fs.readdirSync(path.join(r, 'skills'))) otherSk += words(desc(path.join(r, 'skills', d, 'SKILL.md'))); } catch { /* no skills */ } }
  add(start, 'Kit skill descriptions', 'kit', kitSk, 'Every session'); add(start, 'Other skill descriptions', 'computer', otherSk, 'Every session, used or not');
  const T = TASKS[task] || TASKS['Bug fix'], more = [], stack = stackSkill(dir);
  for (const s of T.skills.map((x) => (x === '$stack' ? stack : x))) { const f = path.join(KIT, 'skills', s, 'SKILL.md'); if (exists(f)) add(more, `Skill ${s}`, 'kit', readText(f), s === stack ? 'The stack of this project' : 'This kind of task'); }
  for (const r of pathRules(dir)) { const hit = !r.globs.length || T.files.some((f) => r.globs.some((g) => globToRegex(g).test(f))); if (hit) add(more, `Path rule ${r.name}`, 'project', r.words, r.globs.length ? `Matches ${r.globs.join(', ')}` : 'No paths: read every session'); }
  const sum = (l, s) => l.filter((x) => !s || x.source === s).reduce((a, x) => a + x.tokens, 0);
  return { start, task: more, note: T.note || '', stack, total: sum(start), added: sum(more), split: { kit: sum(start, 'kit'), computer: sum(start, 'computer'), project: sum(start, 'project') } };
}
