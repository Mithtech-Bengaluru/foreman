// Suggestions to improve the workflow. Kept on this computer (~/.claude/mithtech-kit/suggestions.json); never in the kit repo.
// Two sources: `measured()` turns numbers of this computer into suggestions without tokens; Claude adds others with
// `foreman.mjs suggest '<json>'` when the user asks for it (/mithtech:suggest).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { CLAUDE_DIR, localConfig, readJSON, writeJSON } from './common.mjs';

export const KINDS = ['Tool', 'Hook', 'Instruction', 'Tests', 'Workflow'];
export const LEVELS = ['much better', 'better', 'a little better', 'no change', 'a little worse', 'worse'];
const FILE = () => path.join(CLAUDE_DIR, 'mithtech-kit', 'suggestions.json');
const computer = () => localConfig().machine || os.hostname().split('.')[0];
const load = () => readJSON(FILE(), { items: [] }) || { items: [] };
const save = (d) => { fs.mkdirSync(path.dirname(FILE()), { recursive: true }); writeJSON(FILE(), d); };
const idOf = (s) => crypto.createHash('sha1').update(`${s.kind}|${s.title}`).digest('hex').slice(0, 10);

// Required: kind, title, change, helps, slows, time, tokens, computer load (mac), evidence, from.
export function check(s) {
  const bad = [];
  if (!KINDS.includes(s.kind)) bad.push(`kind must be one of ${KINDS.join(', ')}`);
  for (const k of ['title', 'change', 'helps', 'slows', 'evidence', 'from']) if (typeof s[k] !== 'string' || !s[k].trim()) bad.push(`${k} is missing`);
  for (const k of ['time', 'tokens', 'mac']) if (!LEVELS.includes(s[k])) bad.push(`${k} must be one of ${LEVELS.join(', ')}`);
  for (const [k, v] of Object.entries(s)) if (typeof v === 'string' && v.length > 1200) bad.push(`${k} is too long`);
  return bad;
}
const KEEP = ['kind', 'title', 'change', 'helps', 'slows', 'time', 'tokens', 'mac', 'evidence', 'from', 'effort', 'risk', 'rule', 'text', 'by'];
export function add(s) {
  const bad = check(s); if (bad.length) throw new Error(bad.join('; '));
  const d = load(), id = idOf(s), old = d.items.find((x) => x.id === id), item = Object.fromEntries(KEEP.filter((k) => s[k]).map((k) => [k, String(s[k])]));
  if (old) Object.assign(old, item, { seen: new Date().toISOString() });
  else d.items.push({ id, ...item, by: item.by || 'Claude', computer: computer(), at: new Date().toISOString(), state: 'new' });
  save(d); return id;
}
export function setState(id, state, note = '') {
  if (!['new', 'accepted', 'dismissed', 'done'].includes(state)) throw new Error('unknown state');
  const d = load(), s = d.items.find((x) => x.id === id); if (!s) throw new Error('no such suggestion');
  Object.assign(s, { state, note: String(note).slice(0, 500), decided: new Date().toISOString() }); save(d); return s;
}
export const list = () => load().items;

// numbers -> suggestions; each has a threshold, so a quiet computer gets none
export function measured(ins) {
  const run = (k) => ins.runs.find((r) => r.kind === k) || { n: 0, min: 0, avg: 0, long: 0 }, h = (m) => `${(m / 60).toFixed(1)} hours`, span = `in the last ${ins.days} days`;
  const out = [], put = (o) => out.push({ by: 'Measured', from: `${ins.transcripts} sessions on this computer, ${span}`, ...o });
  const mig = run('Frappe migrate'); if (mig.min > 120) put({ kind: 'Workflow', title: 'Sync only changed documents instead of a full migrate', change: 'While building, use dev-sync.mjs: it reloads the changed DocTypes and fixtures. Keep the full migrate for patches, the gate and production.', helps: `A migrate takes ${mig.avg} minutes on average here, because the bench holds many apps.`, slows: 'A full migrate can still find a problem later that the quick sync does not show.', time: 'much better', tokens: 'a little better', mac: 'much better', evidence: `${mig.n} migrations took ${h(mig.min)}; ${mig.long} took over 5 minutes.`, effort: 'Built, ready to use', risk: 'low' });
  const site = run('Frappe new or restored site'); if (site.min > 120) put({ kind: 'Workflow', title: 'Reuse one prepared test site instead of building new ones', change: 'Keep one finished site per bench as a template, refresh it once a week, and copy its database for a fresh test site.', helps: `A new or restored site takes ${site.avg} minutes on average here.`, slows: 'The template can get old, and it needs disk space for one more copy.', time: 'better', tokens: 'no change', mac: 'better', evidence: `${site.n} new or restored sites took ${h(site.min)}.`, effort: 'One script to build', risk: 'medium' });
  const ft = run('Frappe tests'); if (ft.min > 120) put({ kind: 'Tests', title: 'Run Frappe tests by changed file, and set up once', change: 'Use test-changed.mjs: it picks the modules, runs the app setup only once, and skips a run that passed on the same code.', helps: 'Fewer modules run, and repeated runs cost nothing.', slows: 'A break in another module shows up only in the gate.', time: 'better', tokens: 'a little better', mac: 'better', evidence: `${ft.n} Frappe test runs took ${h(ft.min)}; ${ft.long} took over 5 minutes.`, effort: 'Built, ready to use', risk: 'low' });
  const q = ins.questions; if (q.long > 10) put({ kind: 'Workflow', title: 'Ask all open questions in one message', change: 'Change rule E04: collect the open questions of a task, ask up to 4 at once with a recommended answer for each, and go on with everything that does not depend on them.', helps: 'One wait instead of several. Work continues in the meantime.', slows: 'A longer message to read, and one answer can change the next question.', time: 'much better', tokens: 'a little better', mac: 'no change', evidence: `${q.n} questions waited ${q.hours} hours in total; ${q.long} of them over 10 minutes.`, effort: 'One rule', risk: 'low', rule: 'E04' });
  const bk = run('Frappe backup'); if (bk.min > 60) put({ kind: 'Workflow', title: 'Skip backups of local development sites', change: 'Nothing to do with kit 2.6.0 or newer: it no longer asks for them. Update the other computers.', helps: 'Removes a step before each local migration.', slows: 'A failed migration can lose the data of that dev site.', time: 'better', tokens: 'a little better', mac: 'better', evidence: `${bk.n} backups took ${h(bk.min)}.`, effort: 'Update the other computers', risk: 'low' });
  const sec = ins.blocks.filter((b) => /secret|\.npmrc|key files|credential/i.test(b.why)).reduce((s, b) => s + b.n, 0); if (sec > 15) put({ kind: 'Hook', title: 'Do not treat "ssh -i <key>" as reading a key', change: 'Let the guard accept a key file as the -i argument of ssh, scp and rsync, where the program uses the key and shows nothing. Reading or copying a key stays blocked.', helps: 'Server work no longer stops on a wrong block.', slows: 'Nothing. The guard change needs its tests.', time: 'better', tokens: 'better', mac: 'no change', evidence: `${sec} blocks for reading secrets. Many of those still blocked today are ssh commands that only name a key.`, effort: 'Small guard change with tests', risk: 'medium' });
  const big = ins.tokens.projects[0], all = ins.tokens.projects.reduce((s, p) => s + p.out, 0); if (big && all && big.out / all > 0.4) put({ kind: 'Workflow', title: `Shorten what Claude reads in ${big.name}`, change: 'Open that project in Foreman, cut its start-up files, and begin a fresh session for each separate task.', helps: 'Long sessions resend their whole history with each step.', slows: 'A fresh session has to read the project file again.', time: 'a little better', tokens: 'better', mac: 'no change', evidence: `${big.name} wrote ${Math.round((big.out / all) * 100)} percent of the output tokens of the ten busiest projects.`, effort: 'About an hour', risk: 'low' });
  return out;
}
export function refresh(ins) { for (const s of measured(ins)) add(s); return list(); }
