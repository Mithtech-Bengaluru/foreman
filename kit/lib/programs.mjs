// The registry of live programs (rules P07, P08) and what they wait for. One owner for both outputs:
// `programs.mjs pending` prints a table, Foreman's Work screen shows the same list.
import fs from 'node:fs';
import path from 'node:path';
import { CLAUDE_DIR, readJSON, writeJSON, readText, exists } from './common.mjs';

export const REG = () => process.env.MITHTECH_PROGRAMS || path.join(CLAUDE_DIR, 'mithtech-kit', 'programs.json');
export const load = () => { const r = readJSON(REG(), {}); r.programs ||= {}; r.resources ||= {}; return r; };
export const save = (r) => { fs.mkdirSync(path.dirname(REG()), { recursive: true }); writeJSON(REG(), r); };
export const active = (r) => Object.entries(r.programs).filter(([, p]) => p.status !== 'done');

/** Per live program: modules whose next gate waits for approval, and open questions. */
export function pending(r = load()) {
  return active(r).map(([slug, p]) => {
    const prog = path.join(p.repo, 'docs', 'programs', slug);
    const approved = new Set(readText(path.join(prog, 'approvals.md')).split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((c) => c.length >= 7 && /approved/i.test(c[4])).map((c) => `${c[1]}/${c[2]}`));
    const mods = exists(path.join(prog, 'modules')) ? fs.readdirSync(path.join(prog, 'modules')).filter((m) => fs.statSync(path.join(prog, 'modules', m)).isDirectory()) : [];
    const waiting = [];
    for (const m of mods) for (const [g, f] of [['G1', 'G1.md'], ['G2', 'G2.html'], ['G3', 'G3.md']]) {
      if (approved.has(`${g}/${m}`)) continue;
      if (exists(path.join(prog, 'modules', m, f))) waiting.push(`${g}/${m}`);
      break;
    }
    const questions = readText(path.join(p.repo, '.claude', 'tasks', slug, 'questions.md')).split('\n').filter((l) => /^\s*-\s/.test(l)).length;
    return { slug, repo: p.repo, waiting, questions };
  });
}
