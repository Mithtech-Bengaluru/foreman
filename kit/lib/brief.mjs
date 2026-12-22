// One unit's brief (docs/programs/<slug>/briefs/<unit>.md) and its record in the task folder. worker.mjs and
// `programs.mjs next` both read them here.
import fs from 'node:fs';
import path from 'node:path';
import { readText, exists } from './common.mjs';
import { loadRouting, resolve, floorIds } from './route.mjs';

export const briefsDir = (root, slug) => path.join(root, 'docs', 'programs', slug, 'briefs');
export const tasksDir = (root, slug) => path.join(root, '.claude', 'tasks', slug);
export const units = (root, slug) => { const d = briefsDir(root, slug); return exists(d) ? fs.readdirSync(d).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)).sort() : []; };

/** Throws when the brief is missing or its Route or Floor line is wrong. */
export function parseBrief(root, slug, unit, { routing = loadRouting(), cfg } = {}) {
  const t = readText(path.join(briefsDir(root, slug), `${unit}.md`));
  if (!t) throw new Error(`no brief docs/programs/${slug}/briefs/${unit}.md`);
  const block = (name) => ((t.match(new RegExp('```' + name + '\\n([\\s\\S]*?)```')) || [])[1] || '').split('\n').map((s) => s.trim()).filter((s) => s && !s.startsWith('#'));
  const rv = (t.match(/^[\s>*-]*Route:[ \t]*([a-z][\w./-]*)/im) || [])[1] || 'feature';
  const floors = ((t.match(/^[\s>*-]*Floor:[ \t]*([^\n|]+)/im) || [])[1] || '').split(/[,\s]+/).filter((f) => floorIds(routing).includes(f));
  const reason = (t.match(/Route:[^\n]*\|\s*Reason:\s*(.+)/i) || [])[1];
  let r;
  try { r = resolve(rv, { floors, routing, ...(cfg ? { cfg } : {}) }); } catch (e) { throw new Error(`bad Route/Floor in brief ${unit}: ${e.message}`); }
  return {
    unit, owner: ((t.match(/Owner:\s*([^\n|]+)/i) || [])[1] || 'session').trim(),
    wave: ((t.match(/Wave:\s*([^\n|]+)/i) || [])[1] || '?').trim(),
    route: rv, floors, model: r.alias, effort: r.effort, reason: reason ? `${reason.trim()}${floors.length ? ` (floor ${floors.join(', ')})` : ''}` : r.reason,
    tokens: Number(((t.match(/Token estimate:\s*([\d_,.]+)\s*(k)?/i) || [])[1] || '0').replace(/[_,]/g, '')) * (/Token estimate:\s*[\d_,.]+\s*k/i.test(t) ? 1000 : 1),
    visible: /^[\s>*-]*Session:[ \t]*visible\b/im.test(t), // else a headless worker
    owns: block('owns'), contracts: block('contracts'), gate: ((t.match(/## Gate command\s*\n+`([^`]+)`/) || [])[1] || ''),
  };
}

// tokens.log: time | unit | model/effort (or `visible`) | N tokens (est M) | $cost | status. Status: finished, exit-N,
// no-start: <cause> (the model never ran), paused-over-budget, owns-violation; a visible session: started, finished, failed.
export function logRun(root, slug, unit, { setting, tokens = 0, estimate = 0, cost = 0, status }) {
  fs.mkdirSync(tasksDir(root, slug), { recursive: true });
  fs.appendFileSync(path.join(tasksDir(root, slug), 'tokens.log'), `${new Date().toISOString()} | ${unit} | ${setting} | ${tokens} tokens (est ${estimate}) | $${cost.toFixed(3)} | ${status}\n`);
}
/** What tokens.log says about a unit: its last status (null: no run) and the failed runs since its last finish. A run
 *  that used no tokens failed to start: it says nothing about the model, so it does not count as failed work. */
export function runLog(root, slug, unit) {
  let failures = 0, last = null;
  for (const l of readText(path.join(tasksDir(root, slug), 'tokens.log')).split('\n')) {
    const c = l.split(' | ');
    if (c[1] !== unit) continue;
    last = (c[5] || '').trim();
    if (last.startsWith('exit-') && /^0 tokens/.test(c[3])) last = `no-start: ${last}`; // logs before 3.2
    if (last.startsWith('finished')) { last = 'finished'; failures = 0; } else if (last.startsWith('exit-') || last === 'failed') failures++;
  }
  return { last, failures };
}

// ---------- questions.md: one `- [<unit>] <question>` line each; `- [answered] [<unit>] ...` after the answer ----------
const questionsFile = (root, slug) => path.join(tasksDir(root, slug), 'questions.md');
const OPEN = /^\s*-\s+(?!\[answered\])(?:\[([^\]]+)\])?\s*(.*)/i;
/** The open lines: { unit, text }. `unit` is null when the line names none, and `review` for a comment from the review page. */
export const openQuestions = (root, slug) => readText(questionsFile(root, slug)).split('\n').map((l) => l.match(OPEN)).filter(Boolean).map((m) => ({ unit: m[1]?.trim() || null, text: m[2].trim() }));
export function markAnswered(root, slug, unit) {
  const f = questionsFile(root, slug), old = readText(f);
  const now = old.split('\n').map((l) => (l.match(OPEN)?.[1]?.trim() === unit ? l.replace(/^(\s*-\s+)/, '$1[answered] ') : l)).join('\n');
  if (now !== old) fs.writeFileSync(f, now);
}
