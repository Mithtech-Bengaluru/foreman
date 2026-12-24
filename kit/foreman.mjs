#!/usr/bin/env node
// Foreman: see and manage every instruction, tool and script of the kit in your browser. macOS, Windows and Linux.
//   node kit/foreman.mjs [--port 4388] [--no-open]      start it; Ctrl-C stops it. --port 0 takes a free port
//                                                       --exit-on-stdin-close: stop when the parent process goes (desktop app)
//   node kit/foreman.mjs report                         numbers of this computer, for Claude (no commands, no file text)
//   node kit/foreman.mjs tests [days]                   where test time goes: full runs, waiting, escaped bugs (default 7 days)
//   node kit/foreman.mjs suggest '<json>'               add a suggestion (fields: kit/lib/suggestions.mjs); - reads it from stdin
//   node kit/foreman.mjs accepted                       suggestions the user accepted and nobody did yet
//   node kit/foreman.mjs done <id>                      mark one as done
// The page answers only to this computer's own browser, with a key made at each start. It runs only the scripts listed
// below, never a typed command, and never commits, pushes, publishes or deploys. The kit works the same without it.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { KIT, HOME, CLAUDE_DIR, IS_WIN, exists, readText, readJSON, run, git, localConfig, saveLocalConfig, kitVersion } from './lib/common.mjs';
import { inventory, problems, hash, words, fixText, FIXABLE } from './lib/inventory.mjs';
import { secretWhy } from './lib/guard.mjs';
import { insights } from './lib/insights.mjs';
import { history } from './lib/runs.mjs';
import * as Sug from './lib/suggestions.mjs';
import * as Agents from './lib/agents.mjs';
import * as Out from './lib/outsiders.mjs';
import { program as reviewOf } from './lib/approvals.mjs';
import * as U from './lib/usage.mjs';
import { reads, TASKS, pathRules, matchFiles } from './lib/reads.mjs';
import { proposals } from './lib/lessons.mjs';
import { similar } from './lib/inbox.mjs';
import { sets, markSet } from './lib/sets.mjs';
import { pending as programsPending } from './lib/programs.mjs';
import { codingRoots, liveRoots, projectDirs, projectPath, addFolders, removeFolder, ignoreFolders } from './lib/folders.mjs';

const [cmd, arg] = process.argv.slice(2);
// a pipe takes 64 KB at a time: exit only after the whole answer is written
const answer = (o, gap) => new Promise(() => process.stdout.write(`${JSON.stringify(o, null, gap)}\n`, () => process.exit(0)));
if (cmd === 'insights') await answer(await insights(Number(arg) || 14));
if (cmd === 'tests') { console.log((await import('./lib/insights.mjs')).testReport(await insights(Number(arg) || 7))); process.exit(0); }
if (cmd === 'blockers') { const i = inventory(); await answer(await (await import('./lib/blockers.mjs')).blockerProblems({ projectDirs: i.projects.map((x) => projectPath(x)) })); }
if (cmd === 'usage') { (await import('./lib/usage.mjs')).update(); await answer({ ok: true }); }
if (cmd === 'work') await answer(await (await import('./lib/work.mjs')).work());
if (cmd === 'report') { const inv = inventory(), n = {}; for (const e of inv.entries) { const t = (n[e.type] ||= { files: 0, words: 0 }); t.files++; t.words += e.words; } await answer({ insights: await insights(14), instructions: n, problems: problems(inv).map(({ quote, ...p }) => ({ ...p, place: inv.entries.find((e) => e.id === p.id).place })).slice(0, 40), suggestions: Sug.list().map((s) => ({ kind: s.kind, title: s.title, state: s.state })) }, 1); }
if (cmd === 'suggest') { try { const j = JSON.parse(arg === '-' || !arg ? fs.readFileSync(0, 'utf8') : arg); for (const s of Array.isArray(j) ? j : [j]) console.log(`added ${Sug.add(s)}: ${s.title}`); process.exit(0); } catch (e) { console.error(`foreman: ${e.message}`); process.exit(1); } }
if (cmd === 'accepted') { const l = Sug.list().filter((s) => s.state === 'accepted'); console.log(l.length ? JSON.stringify(l, null, 1) : 'none'); process.exit(0); }
if (cmd === 'done') { try { Sug.setState(arg, 'done'); console.log(`done ${arg}`); process.exit(0); } catch (e) { console.error(`foreman: ${e.message}`); process.exit(1); } }

const val = (k) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : null; };
let port = Number(val('--port') ?? 4388);
const key = crypto.randomBytes(24).toString('base64url'), UI = path.join(KIT, 'foreman');
const SAFE = /^(E07|E08|E09|E10|E28|E35|F16|F17|F22|B0[1-4])$/;

// ---------- data, read again when something changed ----------
let inv = null;
const data = (fresh) => { if (!inv || fresh) inv = inventory(); return inv; };
const entry = (id) => { const e = data().entries.find((x) => x.id === id); if (!e) throw new Error('This instruction is gone. Press Refresh.'); return e; };
const projectDir = (p) => { const i = data(); if (!p) return i.root || HOME; if (!i.projects.includes(p)) throw new Error('unknown project'); return projectPath(p); };
const head = ({ text, file, ...e }) => e;

// ---------- edits: one at a time, with a copy and one undo ----------
let last = null;
const copyDir = () => { const d = path.join(CLAUDE_DIR, 'foreman', 'edits', new Date().toISOString().replace(/[:.]/g, '-')); fs.mkdirSync(d, { recursive: true }); return d; };
const put = (f, text) => { const t = `${f}.foreman-tmp`; fs.writeFileSync(t, text); try { fs.chmodSync(t, fs.statSync(f).mode); } catch { /* new file */ } fs.renameSync(t, f); };
function remember(what, before) { last = { what, files: Object.entries(before).filter(([f, t]) => readText(f) !== t).map(([f, t]) => ({ f, t, now: hash(readText(f)) })) }; }
function ruleFiles(src) {
  const k = path.join(src, 'kit'), l = [path.join(src, 'RULES.md'), path.join(k, 'templates', 'global-CLAUDE.md')];
  for (const f of fs.readdirSync(path.join(k, 'rules'))) l.push(path.join(k, 'rules', f));
  for (const f of fs.readdirSync(path.join(k, 'lessons'))) l.push(path.join(k, 'lessons', f));
  for (const d of fs.readdirSync(path.join(k, 'skills'))) for (const f of ['SKILL.md', 'reference.md']) if (exists(path.join(k, 'skills', d, f))) l.push(path.join(k, 'skills', d, f));
  return l;
}
function rules(...a) {
  const src = data().source; if (!src) throw new Error('Rules change only in the kit\'s source folder, and this computer has just the installed kit.');
  const before = Object.fromEntries(ruleFiles(src).map((f) => [f, readText(f)]));
  const r = run(process.execPath, [path.join(src, 'kit', 'scripts', 'rules.mjs'), ...a]);
  if (r.code) throw new Error((r.err || r.out).split('\n').filter((l) => !/^warning/.test(l))[0] || 'rules.mjs refused it');
  remember(r.out.split('\n')[0], before); data(true);
  return { ok: true, message: r.out.split('\n')[0], files: last.files.length };
}
const edits = {
  rule({ action, id, base, text, why, check, group, title, reason, confirm }) {
    if (action === 'add') { const t = String(text || '').trim(); if (!t) throw new Error('Write the rule first.'); return rules('add', group, t, ...(why ? ['--why', why] : []), ...(check ? ['--check', check] : [])); }
    if (action === 'rename') return rules('rename', group, String(title || ''));
    const e = entry(id); if (e.type !== 'Rule') throw new Error('not a rule');
    if (SAFE.test(e.key) && confirm !== e.key) throw new Error(`This is a safety rule. Type ${e.key} to change it.`);
    if (hash(entry(id).text) !== base) throw new Error('The rule changed since you opened it. Press Refresh and look again.');
    if (action === 'edit') return rules('edit', e.key, '--text', String(text || ''), '--why', String(why || ''), '--check', String(check || ''));
    if (action === 'move') return rules('move', e.key, group);
    if (action === 'retire') { if (!String(reason || '').trim()) throw new Error('Give a reason.'); return rules('retire', e.key, String(reason).trim()); }
    throw new Error('unknown action');
  },
  file({ action, id, base, text }) {
    const e = entry(id); if (!e.edit || e.type === 'Rule' || !e.file || secretWhy(e.file)) throw new Error('This one cannot be changed here.');
    const now = readText(e.file); if (hash(now) !== base) throw new Error('The file changed since you opened it. Nothing was saved. Press Refresh and look again.');
    if (/kit-rules:\w+:start|kit-lessons:\w+:start/.test(now)) { const gen = (s) => (s.match(/<!-- kit-(rules|lessons):\w+:start -->[\s\S]*?<!-- kit-\1:\w+:end -->/g) || []).join(); if (action === 'save' && gen(now) !== gen(String(text))) throw new Error('The marked rule and lesson blocks are generated. Change those under Rule.'); }
    const d = copyDir(); fs.copyFileSync(e.file, path.join(d, path.basename(e.file)));
    const before = { [e.file]: now };
    if (action === 'save') put(e.file, String(text));
    else if (action === 'remove') {
      fs.rmSync(e.file);
      const idx = path.join(path.dirname(e.file), 'MEMORY.md'); // a memory also leaves its line in the index
      if (e.type === 'Memory' && exists(idx) && idx !== e.file) { before[idx] = readText(idx); put(idx, before[idx].split('\n').filter((l) => !l.includes(`](${path.basename(e.file)})`)).join('\n')); }
    } else throw new Error('unknown action');
    remember(`${action === 'save' ? 'saved' : 'removed'} ${e.place}`, before); data(true);
    return { ok: true, message: `${last.what}. A copy is in ${d}` };
  },
  // fix problems: one file (id, optional line) or every problem of one kind in a set of files (ids, kind). Preview unless apply.
  fix({ id, ids, kind, line, base, apply }) {
    const P = problems(data()), rt = Object.fromEntries(data().entries.filter((e) => e.type === 'Rule').map((e) => [e.key, e.text]));
    const files = [], list = ids ? ids.map(String) : [String(id)];
    for (const i of list) {
      const e = entry(i); if (!e.edit || !e.file || e.type === 'Rule' || secretWhy(e.file)) continue;
      const items = P.filter((p) => p.id === e.id && FIXABLE.has(p.kind) && (!kind || p.kind === kind) && (!line || p.line === Number(line)));
      const now = readText(e.file); if (!items.length) continue;
      if (!ids && base && hash(now) !== base) throw new Error('The file changed since you opened it. Press Refresh and look again.');
      const r = fixText(now, items, rt); if (r) files.push({ e, now, ...r });
    }
    if (!files.length) throw new Error('Nothing here can be fixed by itself. Edit it by hand, or ask Claude.');
    const change = files.map(({ e, change: c }) => ({ place: e.place, change: c }));
    if (!apply) return { preview: change, lines: change.reduce((n, f) => n + f.change.length, 0) };
    const d = copyDir(), before = {};
    for (const f of files) { fs.copyFileSync(f.e.file, path.join(d, `${hash(f.e.file)}-${path.basename(f.e.file)}`)); before[f.e.file] = f.now; put(f.e.file, f.text); }
    const n = change.reduce((k, f) => k + f.change.length, 0);
    remember(`fixed ${n} line${n > 1 ? 's' : ''} in ${files.length} file${files.length > 1 ? 's' : ''}`, before); data(true);
    return { ok: true, message: `${last.what}. Copies are in ${d}` };
  },
  undo() {
    if (!last) throw new Error('Nothing to undo.');
    for (const x of last.files) if (hash(readText(x.f)) !== x.now) throw new Error(`${path.basename(x.f)} changed after that edit, so it stays as it is.`);
    for (const x of last.files) { if (x.t === '' && !exists(x.f)) continue; put(x.f, x.t); }
    const m = last.what; last = null; data(true); return { ok: true, message: `Undone: ${m}` };
  },
};

// ---------- scripts: a fixed list ----------
const S = (f, ...a) => [process.execPath, path.join(KIT, f), ...a];
const site = (o) => { if (!/^[\w.-]{3,80}$/.test(o.site || '')) throw new Error('Type the name of a dev site first.'); return o.site; };
const local = (o) => { if (!/^https?:\/\/(localhost|127\.0\.0\.1|[\w-]+\.localhost)(:\d+)?(\/\S*)?$/.test(o.url || '')) throw new Error('Type the address of a page on this computer, such as http://localhost:5173'); return o.url; };
const SCRIPTS = {
  gate: { name: 'Run the gate', what: 'Every test of the project. Quick checks go first.', group: 'project', cmd: () => S('scripts/gate.mjs') },
  changed: { name: 'Test changed files', what: 'Only the tests that belong to your changes. A Frappe app needs a dev site.', group: 'project', opt: 'site', cmd: (o) => S('scripts/test-changed.mjs', ...(o.site ? ['--site', site(o)] : [])) },
  findings: { name: 'Look at changed lines', what: 'Secrets, Python errors and Frappe mistakes. Reports only.', group: 'project', cmd: () => S('scripts/check-changed.mjs') },
  types: { name: 'Check types', what: 'Fast check with TypeScript 7.', group: 'project', cmd: () => S('scripts/typecheck.mjs') },
  screens: { name: 'Compare a screen', what: 'Light, dark and phone against the approved pictures.', group: 'project', need: 'url', cmd: (o) => S('scripts/screens.mjs', `${(o.name || 'page').replace(/[^\w-]/g, '-')}=${local(o)}`) },
  dup: { name: 'Find duplicates', what: 'Fields, DocTypes and models that exist already.', group: 'project', cmd: () => S('dupcheck.mjs') },
  sync: { name: 'Sync a dev site', what: 'Loads only the changed documents, instead of a full migrate.', group: 'project', need: 'site', cmd: (o) => S('scripts/dev-sync.mjs', '--site', site(o)) },
  drift: { name: 'Site changes in no app', what: 'Custom fields and scripts that live only in a site.', group: 'project', need: 'site', cmd: (o) => S('driftcheck.mjs', site(o)) },
  doctor: { name: 'Check the kit', what: 'Version, login, hooks and skills of this computer.', group: 'computer', cmd: () => S('install.mjs', '--doctor') },
  health: { name: 'Memory, load and disk', what: 'Is there room for more work?', group: 'computer', cmd: () => S('scripts/health.mjs') },
  slots: { name: 'Running heavy jobs', what: 'Full test runs and builds that are active now.', group: 'computer', cmd: () => S('scripts/slot.mjs', 'status') },
  pending: { name: 'What waits for me', what: 'Approvals and questions of every program.', group: 'computer', cmd: () => S('scripts/programs.mjs', 'pending') },
  minimax: { name: 'Check MiniMax', what: 'Shows the MiniMax settings of this computer. Never shows the key.', group: 'computer', cmd: () => S('scripts/minimax.mjs', 'doctor') },
  usage: { name: 'Cost per day', what: 'Dollars by day, from ccusage. Token counts are under Time and tokens.', group: 'computer', cmd: () => ['ccusage', 'daily'] },
  oldkit: { name: 'Preview: replace an old kit', what: 'Shows what a clean install would remove. Changes nothing. The install itself runs in a terminal.', group: 'computer', cmd: () => S('scripts/clean-install.mjs') },
  update: { name: 'Update this install', what: 'Installs the kit of its folder again, with the plugin, rules and skills.', group: 'upkeep', cmd: () => S('install.mjs', '--update') },
  blocks: { name: 'Project kit blocks', what: 'Updates the kit block in each project CLAUDE.md.', group: 'upkeep', cmd: () => S('install.mjs', '--update-projects') },
  cleanapply: { name: 'Remove the old kit and install', what: 'Look at the list first. A copy of everything removed is kept.', group: 'upkeep', ask: 'Remove the old kit and install Foreman? Look at the list first.', input: 'yes\n', cmd: () => S('scripts/clean-install.mjs', '--apply') },
  tools: { name: 'Install missing tools', what: 'Installs what the list below misses.', group: 'tools', cmd: () => S('scripts/devtools.mjs', 'setup') },
};
const jobs = new Map(); let jobNo = 0;
function start(id, o) {
  const s = SCRIPTS[id]; if (!s) throw new Error('unknown script');
  if ([...jobs.values()].filter((j) => !j.done).length >= 3) throw new Error('Three scripts are running. Wait for one to end.');
  const c = s.cmd(o || {}), cwd = s.group === 'project' ? projectDir(o.project || (() => { throw new Error('Pick a project at the top first.'); })()) : path.dirname(KIT);
  const j = { id: String(++jobNo), script: id, name: s.name, project: o?.project || '', out: '', code: null, done: false, at: Date.now() };
  const win = IS_WIN && !/\.exe$/i.test(c[0]); // .cmd programs need the shell on Windows; every argument here is checked above
  const p = spawn(c[0], c.slice(1), { cwd, shell: win, detached: !IS_WIN, windowsHide: true, stdio: [s.input ? 'pipe' : 'ignore', 'pipe', 'pipe'], env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' } });
  if (s.input) p.stdin.on('error', () => {}).end(s.input);
  const take = (d) => { j.out = (j.out + d.toString('utf8').replace(/\x1b\[[0-9;]*[A-Za-z]/g, '')).slice(-60000); };
  p.stdout.on('data', take); p.stderr.on('data', take);
  const end = (code) => { if (j.done) return; j.done = true; j.code = code; j.secs = Math.round((Date.now() - j.at) / 1000); };
  p.on('error', (e) => { take(`Could not start: ${e.code === 'ENOENT' ? `${c[0]} is not installed` : e.message}`); end(127); }); p.on('close', (code) => end(code ?? 1));
  j.stop = () => { if (j.done) return; take('\nStopped.'); if (IS_WIN) run('taskkill', ['/PID', String(p.pid), '/T', '/F']); else try { process.kill(-p.pid, 'SIGTERM'); } catch { p.kill(); } };
  jobs.set(j.id, j); if (jobs.size > 30) for (const [k, x] of jobs) if (x.done) { jobs.delete(k); break; }
  return { job: j.id };
}
const child = (a, input, cwd) => new Promise((ok, no) => { const p = spawn(a[0], a.slice(1), { cwd, windowsHide: true }); let o = '', e = ''; p.stdout.on('data', (d) => { o += d; }); p.stderr.on('data', (d) => { e += d; }); p.on('error', no); p.on('close', (c) => (c ? no(new Error(e.trim().split('\n')[0] || `it ended with ${c}`)) : ok(o))); p.stdin.end(input || ''); });

let ins = null, insRun = null;
const numbers = (fresh) => { if (ins && !fresh && Date.now() - ins.t < 36e5) return Promise.resolve(ins.d); insRun ||= child([process.execPath, path.join(KIT, 'foreman.mjs'), 'insights']).then((o) => { const d = JSON.parse(o); ins = { t: Date.now(), d }; Sug.refresh(d); return d; }).finally(() => { insRun = null; }); return insRun; };

const cache = {}; // answers from a child process, kept for a while: { at, d, run }
const cached = (name, ms, fresh) => { const c = (cache[name] ||= {}); if (c.d && !fresh && Date.now() - c.at < ms) return Promise.resolve(c.d); c.run ||= child([process.execPath, path.join(KIT, 'foreman.mjs'), name]).then((o) => { c.d = JSON.parse(o); c.at = Date.now(); return c.d; }).finally(() => { c.run = null; }); return c.run; };
let wk = null, wkRun = null;
// the project list changed: read it again when asked
const reread = () => { inv = null; wk = null; };
const workData = (fresh) => { if (wk && !fresh && Date.now() - wk.t < 3e5) return Promise.resolve(wk.d); wkRun ||= child([process.execPath, path.join(KIT, 'foreman.mjs'), 'work']).then((o) => { const d = JSON.parse(o); wk = { t: Date.now(), d }; return d; }).finally(() => { wkRun = null; }); return wkRun; };
const routingFile = () => path.join(data().source || path.dirname(KIT), 'kit', 'routing.json');
function agentsView() {
  const R = readJSON(routingFile(), { models: {}, routes: [], floors: [], effortLevels: [] }), c = localConfig(), ch = Agents.choices(c), mm = c.minimax || {};
  const problem = !mm.envFile ? 'minimax.envFile is not set' : !exists(mm.envFile) ? 'the file in minimax.envFile is missing' : !(mm.outputDir || process.env.TTS_OUTPUT) ? 'minimax.outputDir is not set' : '';
  return { source: data().source ? data().show(data().source) : '', cfg: data().show(path.join(CLAUDE_DIR, 'foreman.local.json')), allowFable: !!c.allowFable, models: R.models, efforts: R.effortLevels, routes: R.routes.map(({ id, work, model, effort }) => ({ id, work, model, effort })), floors: R.floors,
    minimax: { ready: !problem, problem, on: ch.minimax.on, uses: Agents.MINIMAX_USES.map((u) => ({ ...u, on: ch.minimax.uses[u.id] })) },
    others: Agents.detect().map((x) => ({ ...x, where: x.where ? data().show(x.where) : '', on: !!ch.others[x.id]?.on, use: ch.others[x.id]?.use || '', model: ch.others[x.id]?.model || '' })), line: Agents.line(c) };
}
function saveAgents(b) {
  const msg = [];
  if (b.minimax || b.others) { saveLocalConfig(Agents.merge(localConfig(), b)); msg.push('Saved. Claude reads it at the next session start'); }
  if (b.allowFable !== undefined) { const c = localConfig(); if (!!c.allowFable !== !!b.allowFable) { saveLocalConfig({ ...c, allowFable: !!b.allowFable }); msg.push(`Fable is ${b.allowFable ? 'allowed' : 'not allowed'} for the largest work`); } }
  if (Array.isArray(b.routes)) {
    const src = data().source; if (!src) throw new Error('Models change only in the kit\'s source folder.');
    const f = routingFile(), before = readText(f), R = JSON.parse(before), M = Object.keys(R.models); let n = 0;
    for (const x of b.routes) { const r = R.routes.find((y) => y.id === x.id); if (!r || !M.includes(x.model) || !R.effortLevels.includes(x.effort)) throw new Error(`Not a valid choice for ${x.id}.`); if (r.model !== x.model || r.effort !== x.effort) { r.model = x.model; r.effort = x.effort; n++; } }
    if (n) {
      const agentsDir = path.join(src, 'kit', 'agents'), files = [f, ...fs.readdirSync(agentsDir).map((a) => path.join(agentsDir, a))], keep = Object.fromEntries(files.map((x) => [x, readText(x)]));
      const d = copyDir(); fs.copyFileSync(f, path.join(d, 'routing.json')); put(f, `${JSON.stringify(R, null, 2)}\n`);
      const route = path.join(src, 'kit', 'scripts', 'route.mjs'), chk = run(process.execPath, [route, '--check']);
      if (chk.code) { put(f, before); throw new Error(`Not saved: ${(chk.err || chk.out).split('\n')[0]}`); }
      const sy = run(process.execPath, [route, '--sync-agents']); remember(`changed ${n} model choice${n > 1 ? 's' : ''}`, keep);
      msg.push(`${n} model choice${n > 1 ? 's' : ''} saved and checked; ${sy.out || 'agents updated'}. Commit kit/routing.json to share it`);
    }
  }
  return { ok: true, message: msg.length ? `${msg.join('. ')}.` : 'Nothing changed.' };
}

// inside the desktop app the page also has the app's own settings, over Tauri's bridge
const IN_APP = !!process.env.FOREMAN_APP;
const api = {
  state: () => { const i = data(), src = i.source; return { app: IN_APP, version: kitVersion(), computer: localConfig().machine || '', projects: i.projects, root: liveRoots().map(i.show).join(', ') || i.show(HOME), source: src ? i.show(src) : '', undo: last?.what || '', scripts: Object.entries(SCRIPTS).map(([id, s]) => ({ id, name: s.name, what: s.what, group: s.group, need: s.need || '', opt: s.opt || '', ask: s.ask || '' })), workflow: readJSON(path.join(UI, 'workflow.json'), { stages: [] }) }; },
  list: (q) => { const i = data(q.fresh === '1'); return { entries: i.entries.map(head), limit: 750, global: words(readText(path.join(i.source || path.dirname(KIT), 'kit', 'templates', 'global-CLAUDE.md'))), groups: i.source ? i.entries.filter((e) => e.type === 'Rule').reduce((m, e) => { const f = path.basename(e.file); if (!m.some((x) => x.file === f)) m.push({ file: f, title: e.cat, id: (readText(e.file).match(/^- group: (\S+)/m) || [])[1], skill: e.skill }); return m; }, []) : [] }; },
  text: (q) => { const e = entry(q.id), file = e.file && e.type !== 'Rule' && e.type !== 'Lesson' && !['Permission', 'MCP server', 'Setting'].includes(e.type) && !(e.type === 'Hook' && e.key); const t = file ? (e.text.length && !e.edit ? e.text : readText(e.file)) : e.text; return { text: t, base: hash(t) }; },
  search: (q) => { const s = String(q.q || '').toLowerCase().slice(0, 100); return { ids: s ? data().entries.filter((e) => `${e.name} ${e.place} ${e.type} ${e.cat} ${e.topics.join(' ')} ${e.text}`.toLowerCase().includes(s)).map((e) => e.id) : [] }; },
  problems: () => ({ items: problems(data()) }),
  project: (q) => { const d = projectDir(q.p); const g = (...a) => git(d, ...a).out; return { branch: g('rev-parse', '--abbrev-ref', 'HEAD'), unpushed: Number(g('rev-list', '--count', '@{u}..HEAD') || 0), changed: g('status', '--porcelain').split('\n').filter(Boolean).length, gate: history(400).find((r) => r.kind === 'Full gate' && r.project === path.basename(d)) || null }; },
  runs: () => ({ runs: history(60).map(({ cmd: _c, state: _s, ...r }) => r) }),
  job: (q) => { const j = jobs.get(q.id); if (!j) throw new Error('This run is gone.'); const { stop, ...x } = j; return x; },
  insights: (q) => numbers(q.fresh === '1'),
  folders: () => { const all = projectDirs(), c = localConfig(); return { ignored: c.ignoredFolders || [], pins: c.pins || [], hidden: c.hiddenProjects || [], folders: codingRoots().map((f) => ({ path: f, there: exists(f), projects: all.filter((p) => p === f || p.startsWith(f + path.sep)).length })), auto: !!localConfig().autoScan }; },
  sets: () => sets(path.join(data().source || path.dirname(KIT), 'kit')),
  suggestions: () => ({ items: Sug.list(), levels: Sug.LEVELS }),
  tools: async () => { const o = await child([process.execPath, path.join(KIT, 'scripts', 'devtools.mjs')]).catch((e) => String(e.message)), off = localConfig().toolsExclude || []; const D = readJSON(path.join(KIT, 'devtools.json')); return { tools: D.tools.map((t) => ({ id: t.id, version: (t.npm || t.cargo || t.uv || '').split('@').pop() })), off, out: o }; },
  work: (q) => workData(q.fresh === '1'),
  usage: async (q) => { await cached('usage', 3e5, q.fresh === '1'); const ix = readJSON(U.INDEX(), { days: {}, last: {} }), days = Math.min(90, Number(q.days) || 30), first = Object.keys(ix.days).sort()[0] || null;
    const guard = readText(path.join(CLAUDE_DIR, 'foreman', 'guard.jsonl')).split('\n').map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter((x) => x && Date.parse(x.t) > Date.now() - days * 864e5 && (!q.project || U.projectName(x.cwd) === q.project));
    const asks = {}; for (const g of guard.filter((x) => x.d === 'ask')) asks[g.why] = (asks[g.why] || 0) + 1;
    return { ...U.summary(ix, { days, project: q.project || '' }), last: ix.last, since: first, asks, all: Object.keys(Object.assign({}, ...Object.values(ix.days))).sort() }; },
  reads: (q) => { const d = q.project ? projectDir(q.project) : process.cwd(); return { ...reads(d, q.task), tasks: Object.keys(TASKS), problems: problems(data()).filter((p) => p.kind === 'Conflict' && data().entries.find((e) => e.id === p.id)?.project === q.project).length }; },
  lessons: async () => { await cached('usage', 3e5); const ix = readJSON(U.INDEX(), { days: {} }), s = U.summary(ix, { days: 60 }), since = Object.entries(ix.days).sort().find(([, ps]) => Object.values(ps).some((b) => Object.keys(b.lesson || {}).length))?.[0] || null; return { items: proposals(s.lesson, { since }), since, source: !!data().source }; },
  globs: (q) => { const e = entry(q.id); if (e.type !== 'Path rule') throw new Error('not a path rule'); const dir = path.dirname(path.dirname(path.dirname(e.file))), r = pathRules(dir).find((x) => x.file === e.file) || { globs: [] }, globs = q.glob ? [String(q.glob).slice(0, 200)] : r.globs; return { globs: r.globs, tried: globs, ...matchFiles(dir, globs) }; },
  memdups: () => { const m = data().entries.filter((e) => e.type === 'Memory' && !/^Index of/.test(e.name) && e.words > 3 && e.words < 400), groups = [], used = new Set();
    for (let i = 0; i < m.length; i++) { if (used.has(i)) continue; const g = [m[i]]; for (let j = i + 1; j < m.length; j++) if (!used.has(j) && path.dirname(m[j].file) !== path.dirname(m[i].file) && similar(m[i].text, m[j].text) > 0.75) { g.push(m[j]); used.add(j); } if (g.length > 1) groups.push(g.map(({ id, name, place, project, mtime }) => ({ id, name, place, project, mtime }))); }
    return { groups: groups.slice(0, 50) }; },
  changes: () => { const src = data().source || path.dirname(KIT), l = git(src, 'log', '--since=90.days', '--format=%cI%x09%s', '--', 'kit/rules', 'kit/skills', 'kit/lessons', 'kit/hooks').out.split('\n').filter(Boolean).map((x) => { const [at, ...m] = x.split('\t'); return { at, what: m.join(' ') }; }); return { items: l.slice(0, 60) }; },
  around: async (q) => { await cached('usage', 3e5); return U.around(readJSON(U.INDEX(), { days: {} }), String(q.at || ''), q.project || ''); },
  agents: () => agentsView(),
  blockers: (q) => cached('blockers', 6e5, q.fresh === '1'),
  outsiders: () => ({ items: Out.list(), copies: data().show(Out.COPIES) }),
  clean: async (q) => JSON.parse(await child([process.execPath, path.join(KIT, 'scripts', 'tidy.mjs'), '--json', '--dir', projectDir(q.p)])),
};
const post = {
  rule: edits.rule, file: edits.file, undo: edits.undo, fix: edits.fix,
  addFolders: (b) => { addFolders((b.paths || []).map(String).filter(Boolean)); if (b.ignore?.length) ignoreFolders(b.ignore.map(String)); if (b.scanned) saveLocalConfig({ ...localConfig(), autoScan: true, lastScan: new Date().toISOString() }); reread(); return { ok: true }; },
  removeFolder: (b) => { removeFolder(String(b.path || '')); reread(); return { ok: true }; },
  autoScan: (b) => { saveLocalConfig({ ...localConfig(), autoScan: !!b.on }); return { ok: true }; },
  allowFolder: (b) => { const c = localConfig(); saveLocalConfig({ ...c, ignoredFolders: (c.ignoredFolders || []).filter((f) => f !== b.path) }); return { ok: true }; },
  // pinned and hidden projects, by the path the Projects screen shows
  mark: (b) => { const key = b.kind === 'pin' ? 'pins' : b.kind === 'hide' ? 'hiddenProjects' : null; if (!key || !b.path) throw new Error('unknown mark'); const c = localConfig(), s = new Set(c[key] || []); if (b.on) s.add(String(b.path).slice(0, 500)); else s.delete(b.path); saveLocalConfig({ ...c, [key]: [...s] }); return { ok: true }; },
  // both run as their own process: the picker waits for the user, a scan reads whole drives
  pickFolders: async () => ({ paths: JSON.parse(await child([process.execPath, path.join(KIT, 'scripts', 'folders.mjs'), 'pick'])) }),
  scanFolders: async () => JSON.parse(await child([process.execPath, path.join(KIT, 'scripts', 'folders.mjs'), 'scan'])),
  run: (b) => start(b.script, b), stop: (b) => { jobs.get(String(b.id))?.stop(); return { ok: true }; },
  suggestion: (b) => ({ ok: true, item: Sug.setState(b.id, b.state, b.note) }),
  clean: async (b) => ({ done: JSON.parse(await child([process.execPath, path.join(KIT, 'scripts', 'tidy.mjs'), '--pick', '--dir', projectDir(b.project)], (b.ids || []).join('\n'))) }),
  checkSet: (b) => markSet(path.join(data().source || path.dirname(KIT), 'kit'), { id: String(b.id || ''), on: !!b.on, base: String(b.base || '') }),
  lesson: (b) => { const L = (proposals({}).find((x) => x.id === b.id)) || (() => { throw new Error('No such lesson.'); })();
    if (b.action === 'retire') return rules('retire', L.id, String(b.why || 'not looked up in 60 days (Foreman)'));
    const t = b.action === 'path' ? { title: `Make lesson ${L.id} a path rule`, change: `Turn lesson ${L.id} into a path rule loaded for ${L.glob} in the ${L.stack} projects, then retire the lesson. Lesson: ${L.text}` } : { title: `Make lesson ${L.id} a check`, change: `Add a pattern for lesson ${L.id} to check-changed.mjs, with a test, then retire the lesson. Lesson: ${L.text}` };
    const id = Sug.add({ kind: b.action === 'path' ? 'Instruction' : 'Tests', ...t, helps: 'Claude meets it exactly where it applies instead of searching for it.', slows: 'None while working; a path rule adds a few tokens when a matching file is touched.', time: 'better', tokens: 'better', mac: 'no change', evidence: `Looked up ${L.uses} times in 60 days.`, from: `kit/lessons, lesson ${L.id}` }); Sug.setState(id, 'accepted');
    return { ok: true, message: 'Accepted. Claude builds it: Suggestions, Accepted, Copy for Claude' }; },
  keepMemory: (b) => { const keep = entry(b.keep), drop = (b.drop || []).map(String).map(entry).filter((e) => e.type === 'Memory' && e.id !== keep.id); if (!drop.length) throw new Error('Pick what goes.'); const d = copyDir(), before = {};
    for (const e of drop) { fs.copyFileSync(e.file, path.join(d, `${hash(e.file)}-${path.basename(e.file)}`)); before[e.file] = readText(e.file); fs.rmSync(e.file); const idx = path.join(path.dirname(e.file), 'MEMORY.md'); if (exists(idx)) { before[idx] ??= readText(idx); put(idx, readText(idx).split('\n').filter((l) => !l.includes(`](${path.basename(e.file)})`)).join('\n')); } }
    remember(`removed ${drop.length} copies of one memory`, before); data(true); return { ok: true, message: `${last.what}. Copies are in ${d}` }; },
  agents: (b) => saveAgents(b),
  tryCommand: async (b) => { const c = String(b.command || '').slice(0, 2000); if (!c.trim()) throw new Error('Type a command first.'); const { tryCommand } = await import('./lib/blockers.mjs'); return tryCommand(c, b.project ? projectDir(b.project) : HOME); },
  outsiders: (b) => { const done = Out.remove((b.ids || []).map(String)); data(true); return { done }; },
  review: (b) => { reviewProgram(b.program).decide({ ...b, sha: String(b.sha ?? '') }); return { ok: true }; },
  openProject: (b) => { const w = wk?.d.projects.find((p) => p.path === b.path); if (!w) throw new Error('Unknown project. Press Refresh.'); const c = process.platform === 'darwin' ? 'open' : IS_WIN ? 'explorer.exe' : 'xdg-open'; spawn(c, [w.path], { detached: true, stdio: 'ignore' }).on('error', () => {}).unref(); return { ok: true }; },
  tool: (b) => { const D = readJSON(path.join(KIT, 'devtools.json')); if (!D.tools.some((t) => t.id === b.id)) throw new Error('unknown tool'); const c = localConfig(), s = new Set(c.toolsExclude || []); if (b.off) s.add(b.id); else s.delete(b.id); saveLocalConfig({ ...c, toolsExclude: [...s] }); return { ok: true }; },
  open: (b) => { const e = entry(b.id); if (!e.file || !exists(e.file)) throw new Error('There is no file to open.'); const p = b.folder ? path.dirname(e.file) : e.file; const c = process.platform === 'darwin' ? ['open', b.folder ? [p] : ['-t', p]] : IS_WIN ? ['explorer.exe', [p]] : ['xdg-open', [p]]; spawn(c[0], c[1], { detached: true, stdio: 'ignore' }).on('error', () => {}).unref(); return { ok: true }; },
};

// ---------- gate review of a live program: the same page and files as review.mjs ----------
const reviewProgram = (slug) => { const p = programsPending().find((x) => x.slug === slug); if (!p) throw new Error('No live program with that name.'); return reviewOf(path.resolve(p.repo), slug); };
function reviewPage(slug) {
  const html = reviewProgram(slug).page({ url: '/api/review', header: ['x-foreman', key], extra: { program: slug }, file: (m) => `/review/file?s=${encodeURIComponent(slug)}&m=${encodeURIComponent(m)}` });
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`).join(' ');
  return { html, csp: `default-src 'none'; script-src ${inline} https://cdn.jsdelivr.net; style-src 'unsafe-inline'; img-src data:; connect-src 'self'; frame-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'` };
}

// ---------- server ----------
// the installed package, else the copy the desktop app ships (a computer set up without developer tools)
const TD = [path.join(HOME, '.cache', 'foreman', 'tonaldepth', 'node_modules', '@mithtech-bengaluru', 'tonaldepth-core'), process.env.FOREMAN_TONALDEPTH].filter(Boolean).map((d) => path.join(d, 'dist')).find(exists);
const STATIC = { '/app.js': [path.join(UI, 'app.js'), 'text/javascript'], '/app.css': [path.join(UI, 'app.css'), 'text/css'] };
if (TD) for (const [u, f] of [['tokens.css', 'tokens.resolved.css'], ['base.css', 'compat.css'], ['selection.css', 'components/selection.css'], ['button.css', 'components/button.css'], ['select.css', 'components/select.css']]) STATIC[`/td/${u}`] = [path.join(TD, f), 'text/css'];
// TonalDepth's Select: its state and keyboard logic, drawn by the page (rule E25: no native select)
if (TD) STATIC['/td/select.mjs'] = [path.join(path.dirname(TD), 'src', 'behaviour', 'select', 'select.mjs'), 'text/javascript'];
const same = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const server = http.createServer(async (req, res) => {
  const send = (code, type, body, h = {}) => { res.writeHead(code, { 'content-type': `${type}; charset=utf-8`, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'content-security-policy': `default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'${IN_APP ? ' ipc: http://ipc.localhost' : ''}; img-src 'self' data:; form-action 'none'; base-uri 'none'; frame-ancestors 'none'`, ...h }); res.end(body); };
  const json = (code, o) => send(code, 'application/json', JSON.stringify(o));
  try {
    // another site cannot reach this: the host name, the origin and the key must all fit
    if (!['127.0.0.1', 'localhost'].includes((req.headers.host || '').replace(/:\d+$/, ''))) return send(403, 'text/plain', 'this computer only');
    if (req.headers.origin && !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(req.headers.origin)) return send(403, 'text/plain', 'this page only');
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/') {
      const cookie = (req.headers.cookie || '').match(/(?:^|;\s*)foreman=([\w-]+)/)?.[1];
      if (!same(u.searchParams.get('k'), key) && !same(cookie, key)) return send(403, 'text/html', '<!doctype html><title>Foreman</title><p>Open Foreman with the address that its start command prints.</p>');
      const html = readText(path.join(UI, 'index.html')).replace('__KEY__', key).replace('<!--td-->', TD ? Object.keys(STATIC).filter((x) => /^\/td\/.*\.css$/.test(x)).map((x) => `<link rel="stylesheet" href="${x}">`).join('') : '');
      return send(200, 'text/html', html, { 'set-cookie': `foreman=${key}; HttpOnly; SameSite=Strict; Path=/` });
    }
    if (STATIC[u.pathname]) return send(200, STATIC[u.pathname][1], fs.readFileSync(STATIC[u.pathname][0]));
    if (u.pathname === '/review' || u.pathname === '/review/file') {
      if (!same((req.headers.cookie || '').match(/(?:^|;\s*)foreman=([\w-]+)/)?.[1], key)) return send(403, 'text/plain', 'Open Foreman first.');
      if (u.pathname === '/review') { const r = reviewPage(u.searchParams.get('s')); return send(200, 'text/html', r.html, { 'content-security-policy': r.csp }); }
      const t = reviewProgram(u.searchParams.get('s')).file(u.searchParams.get('m') || ''); if (t === null) return send(404, 'text/plain', 'not found');
      return send(200, 'text/html', t, { 'content-security-policy': "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:", 'x-frame-options': 'SAMEORIGIN' });
    }
    const m = u.pathname.match(/^\/api\/(\w+)$/); if (!m) return send(404, 'text/plain', 'not found');
    if (!same(req.headers['x-foreman'], key)) return json(403, { error: 'Foreman was started again. Open it from its new address.' });
    if (req.method === 'GET' && Object.hasOwn(api, m[1])) return json(200, await api[m[1]](Object.fromEntries(u.searchParams)));
    if (req.method === 'POST' && Object.hasOwn(post, m[1])) {
      let b = ''; for await (const c of req) { b += c; if (b.length > 3e6) return json(413, { error: 'too large' }); }
      return json(200, await post[m[1]](JSON.parse(b || '{}')));
    }
    return send(404, 'text/plain', 'not found');
  } catch (e) { return json(400, { error: e.message }); }
});
// the address of a running Foreman, readable only by this user: a second start (a double-click) opens it again
const RUNNING = path.join(CLAUDE_DIR, 'foreman', 'foreman.url');
const browse = (url) => { if (process.argv.includes('--no-open')) return; const c = process.platform === 'darwin' ? ['open', [url]] : IS_WIN ? ['rundll32', ['url.dll,FileProtocolHandler', url]] : ['xdg-open', [url]]; spawn(c[0], c[1], { detached: true, stdio: 'ignore' }).on('error', () => {}).unref(); };
server.on('error', (e) => {
  const was = e.code === 'EADDRINUSE' && readText(RUNNING).trim();
  if (was && new URL(was).port === String(port)) { console.log(`Foreman is open already: ${was}`); browse(was); setTimeout(() => process.exit(0), 1500); return; }
  console.error(e.code === 'EADDRINUSE' ? `Foreman: port ${port} is in use by another program. Use --port <number>` : e.message); process.exit(1);
});
server.listen(port, '127.0.0.1', () => {
  port = server.address().port;
  // projects added since the last day, when a scan was used
  if (localConfig().autoScan) spawn(process.execPath, [path.join(KIT, 'scripts', 'folders.mjs'), 'auto'], { stdio: 'ignore', windowsHide: true }).on('close', reread).on('error', () => {});
  const url = `http://127.0.0.1:${port}/?k=${key}`;
  try { fs.mkdirSync(path.dirname(RUNNING), { recursive: true }); fs.writeFileSync(RUNNING, `${url}\n`, { mode: 0o600 }); } catch { /* the start works without it */ }
  console.log(`Foreman ${kitVersion()} is open at ${url}\nKeep this window open. Closing it, or Ctrl-C, stops Foreman.`);
  browse(url);
});
process.on('exit', () => { for (const j of jobs.values()) j.stop(); try { if (readText(RUNNING).includes(key)) fs.rmSync(RUNNING); } catch { /* gone */ } });
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(0));
if (process.argv.includes('--exit-on-stdin-close')) process.stdin.on('end', () => process.exit(0)).on('error', () => process.exit(0)).resume();
