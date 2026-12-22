// What the one plan file of a program (docs/programs/<slug>/plan.md) says: the packs it lists, its requirement table and
// what is worth a look (empty reuse marks, long files). approvals.mjs, review.mjs and `programs.mjs next` use it.
// Everything here only reports. A plan without the marker of templates/plan.md belongs to an older program.
import fs from 'node:fs';
import path from 'node:path';
import { readText, exists } from './common.mjs';

export const MARK = /<!--\s*foreman-plan:\s*1\s*-->/;
export const LIMITS = { plan: 1000, note: 600 };
const uncomment = (s) => s.replace(/<!--[\s\S]*?-->/g, ' ');
export const wordCount = (s) => uncomment(s).split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

/** The packs a plan names, as `<module>/<file>`. */
export const listed = (text) => [...new Set([...uncomment(text).matchAll(/\bmodules\/([\w.-]+)\/(G1\.md|G2\.html|G3\.md)\b/g)].map((m) => `${m[1]}/${m[2]}`))];

/** Rows of every table with the columns ID, Requirement, Where, Reuse, Features, Reason (any order, any case). */
export function requirements(text) {
  const out = []; let cols = null;
  for (const l of uncomment(text).split('\n')) {
    if (!/^\s*\|/.test(l)) { cols = null; continue; }
    const c = l.trim().replace(/^\||\|$/g, '').split('|').map((x) => x.trim());
    if (c.every((x) => /^:?-{3,}:?$/.test(x))) continue;
    const head = c.map((x) => x.toLowerCase());
    if (head.includes('id') && head.includes('reuse')) { cols = head; continue; }
    if (!cols) continue;
    const g = (k) => c[cols.indexOf(k)] || '';
    if (!g('id') || g('id').includes('{{')) continue;
    out.push({ id: g('id'), requirement: g('requirement'), where: g('where'), reuse: g('reuse').toLowerCase(), features: g('features').split(/[,\s]+/).filter((x) => x && x !== '-'), reason: g('reason') });
  }
  return out;
}

/** Report-only lines about a program's planning files. */
export function planNotes(prog) {
  const out = [], text = readText(path.join(prog, 'plan.md'));
  if (!MARK.test(text)) return out; // an older program stays as it is
  const rows = requirements(text), ids = (l) => l.map((r) => r.id).join(', ');
  const odd = rows.filter((r) => !['use', 'extend', 'new'].includes(r.reuse)), bare = rows.filter((r) => r.reuse === 'new' && !r.reason);
  if (odd.length) out.push(`no reuse mark (use, extend or new): ${ids(odd)}`);
  if (bare.length) out.push(`"new" without a reason: ${ids(bare)}`);
  const long = (rel, max) => { const n = wordCount(readText(path.join(prog, rel))); if (n > max) out.push(`${rel} has ${n} words (aim for ${max} or fewer)`); };
  long('plan.md', LIMITS.plan);
  const dir = (d) => (exists(path.join(prog, d)) ? fs.readdirSync(path.join(prog, d)).sort() : []);
  for (const m of dir('modules')) for (const f of ['G1.md', 'G3.md']) long(`modules/${m}/${f}`, LIMITS.note);
  for (const f of dir('briefs').filter((x) => x.endsWith('.md'))) long(`briefs/${f}`, LIMITS.note);
  return out;
}
