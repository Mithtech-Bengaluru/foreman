#!/usr/bin/env node
// Registry of live programs for the director level (rules P07, P08). One file per machine:
// ~/.claude/foreman/programs.json. Zero tokens.
//   node kit/scripts/programs.mjs list
//   node kit/scripts/programs.mjs register <slug> --repo <path> [--site <test site>] [--coordinator <session id>] [--shared-repo]
//   node kit/scripts/programs.mjs claim <resource> --program <slug>      one owner per shared resource
//   node kit/scripts/programs.mjs release <resource> | --program <slug>  free one, or all of a program's
//   node kit/scripts/programs.mjs done <slug>                            finish a program and free its resources
//   node kit/scripts/programs.mjs owner <resource>                       print the owning program (exit 1 if none)
//   node kit/scripts/programs.mjs next <slug>                            the one next step, why, the command and who acts;
//                                                                       reads files and git, writes nothing. A program
//                                                                       that is not registered: run it in its repo
//   node kit/scripts/programs.mjs pending [--json]                       open approvals and questions in every program
//                                                                       --json adds the last full gate of each (the desktop app)
// Shared resources: a shared site or stack, a design system, a production site, a contract file. Name them
// plainly, for example `site:framith-final.localhost`, `repo:tonaldepth`, `prod:<site>`.
import path from 'node:path';
import { today, exists, readText } from '../lib/common.mjs';
import { acquire, release as unlock } from '../lib/slots.mjs';
import { history } from '../lib/runs.mjs';
import { REG, load, save, active, pending, nextAction, showNext } from '../lib/programs.mjs';

export { REG };

const [cmd, arg, ...rest] = process.argv.slice(2);
const val = (k) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : null; };
const die = (m, code = 1) => { console.error(m); process.exit(code); };
// one writer at a time: two that read the same list would each save it without the other's change
if (['register', 'claim', 'release', 'done'].includes(cmd)) {
  const lock = await acquire('programs', { n: 1, pollMs: 50, timeoutMs: 30000, label: cmd });
  if (!lock) die('another programs.mjs is still writing; try again');
  process.on('exit', () => unlock(lock));
  if (exists(REG())) try { JSON.parse(readText(REG())); } catch { die(`${REG()} is not valid JSON; repair it first, nothing was changed`); }
}
const r = load();

if (cmd === 'list' || !cmd) {
  const a = active(r);
  if (!a.length) { console.log('no live programs'); process.exit(0); }
  console.log('| Program | Repo | Test site | Coordinator | Resources | Since |\n|---|---|---|---|---|---|');
  for (const [s, p] of a) console.log(`| ${s} | ${p.repo} | ${p.site || '-'} | ${p.coordinator || '-'} | ${Object.keys(r.resources).filter((k) => r.resources[k] === s).join(', ') || '-'} | ${p.since} |`);
} else if (cmd === 'register') {
  if (!arg || !val('--repo')) die('usage: register <slug> --repo <path> [--site x] [--coordinator id] [--shared-repo]', 2);
  const repo = path.resolve(val('--repo'));
  const clash = active(r).find(([s, p]) => s !== arg && p.repo === repo);
  if (clash && !rest.includes('--shared-repo')) die(`repo ${repo} already belongs to live program ${clash[0]}; pass --shared-repo only when the two programs own disjoint files`);
  const site = val('--site');
  const siteClash = site && active(r).find(([s, p]) => s !== arg && p.site === site);
  if (siteClash) die(`test site ${site} already belongs to live program ${siteClash[0]}; give this program a scratch site of its own (F26)`);
  r.programs[arg] = { ...r.programs[arg], repo, site: site || r.programs[arg]?.site || null, coordinator: val('--coordinator') || r.programs[arg]?.coordinator || null, status: 'live', since: r.programs[arg]?.since || today() };
  if (site) r.resources[`site:${site}`] = arg;
  save(r); console.log(`registered ${arg} (${repo})`);
} else if (cmd === 'claim') {
  const prog = val('--program');
  if (!arg || !prog) die('usage: claim <resource> --program <slug>', 2);
  if (!r.programs[prog] || r.programs[prog].status === 'done') die(`no live program ${prog}; register it first`);
  const own = r.resources[arg];
  if (own && own !== prog && r.programs[own]?.status !== 'done') die(`${arg} is owned by ${own}; ask that coordinator or the director to hand it over`);
  r.resources[arg] = prog; save(r); console.log(`${arg} -> ${prog}`);
} else if (cmd === 'release') {
  const prog = val('--program') || (arg === '--program' ? rest[0] : null);
  if (prog) { for (const k of Object.keys(r.resources)) if (r.resources[k] === prog) delete r.resources[k]; }
  else if (arg) delete r.resources[arg];
  else die('usage: release <resource> | --program <slug>', 2);
  save(r); console.log('released');
} else if (cmd === 'done') {
  if (!r.programs[arg]) die(`no program ${arg}`);
  r.programs[arg].status = 'done'; r.programs[arg].ended = today();
  for (const k of Object.keys(r.resources)) if (r.resources[k] === arg) delete r.resources[k];
  save(r); console.log(`${arg} done; resources freed`);
} else if (cmd === 'owner') {
  const own = r.resources[arg];
  if (!own) process.exit(1);
  console.log(own);
} else if (cmd === 'next') {
  if (!arg) die('usage: next <slug>', 2);
  console.log(showNext(nextAction(arg, { reg: r })));
} else if (cmd === 'pending' && arg === '--json') {
  const runs = history(400).filter((x) => x.kind === 'Full gate');
  const gate = (repo) => { const last = runs.find((x) => x.project === path.basename(repo)); return last ? (last.ok ? 'passed' : 'failed') : null; };
  console.log(JSON.stringify({ programs: pending(r).map((p) => ({ ...p, gate: gate(p.repo) })) }));
} else if (cmd === 'pending') {
  console.log('| Program | Waiting for approval | Open questions | Review |\n|---|---|---|---|');
  for (const p of pending(r)) console.log(`| ${p.slug} | ${p.waiting.join(', ') || '-'} | ${p.questions} | cd ${p.repo} && node <kit>/review.mjs ${p.slug} |`);
} else die(`unknown command ${cmd}`, 2);
