// The registry of live programs (rules P07, P08) and what they wait for. One owner for both outputs:
// `programs.mjs pending` prints a table, Foreman's Work screen shows the same list.
// nextAction() names the one next step of a program for `programs.mjs next` and worker.mjs. It writes nothing.
import fs from 'node:fs';
import path from 'node:path';
import { CLAUDE_DIR, KIT, readJSON, writeJSON, readText, exists, git, localConfig } from './common.mjs';
import { program, GATES, PLAN } from './approvals.mjs';
import { MARK } from './plan.mjs';
import { units, parseBrief, runLog, openQuestions, tasksDir } from './brief.mjs';
import { escalate, loadRouting } from './route.mjs';
import { peek } from './health.mjs';
import { readStamp } from './git.mjs';
import { history } from './runs.mjs';

export const REG = () => process.env.FOREMAN_PROGRAMS || path.join(CLAUDE_DIR, 'foreman', 'programs.json');
export const load = () => { const r = readJSON(REG(), {}); r.programs ||= {}; r.resources ||= {}; return r; };
export const save = (r) => { fs.mkdirSync(path.dirname(REG()), { recursive: true }); writeJSON(REG(), r); };
export const active = (r) => Object.entries(r.programs).filter(([, p]) => p.status !== 'done');

/** Per live program: modules whose next gate waits for approval, and open questions. */
export function pending(r = load()) {
  return active(r).map(([slug, p]) => {
    const prog = path.join(p.repo, 'docs', 'programs', slug);
    const approved = new Set(readText(path.join(prog, 'approvals.md')).split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((c) => c.length >= 7 && /approved/i.test(c[4])).map((c) => `${c[1]}/${c[2]}`));
    const mods = exists(path.join(prog, 'modules')) ? fs.readdirSync(path.join(prog, 'modules')).filter((m) => fs.statSync(path.join(prog, 'modules', m)).isDirectory()) : [];
    const waiting = MARK.test(readText(path.join(prog, 'plan.md'))) && !approved.has(PLAN.join('/')) ? [PLAN.join('/')] : [];
    for (const m of mods) for (const [g, f] of GATES) {
      if (approved.has(`${g}/${m}`)) continue;
      if (exists(path.join(prog, 'modules', m, f))) { waiting.push(`${g}/${m}`); break; }
    }
    const questions = openQuestions(p.repo, slug).length;
    return { slug, repo: p.repo, waiting, questions };
  });
}

// ---------- the next action ----------
const q = (s) => (/^[\w@%+=:,./\\-]+$/.test(s) ? s : `"${s}"`);
const node = (script, ...a) => ['node', q(path.join(KIT, script)), ...a].join(' ');
const alive = (pid) => { if (!(pid > 0)) return false; try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
export const showNext = (n) => [`next: ${n.action}`, `why: ${n.why}`, `run: ${n.run || 'none'}`, `who: ${n.who}`, n.also && `meanwhile: ${n.also.action} (${n.also.why})\n  run: ${n.also.run}`, n.units && `units: ${n.units}`, n.note && `note: ${n.note}`].filter(Boolean).join('\n');

// tracker.md: true when every row of the unit is merged or done, 'part' when only some are, false when none, null when no row names it
function tracked(text, unit) {
  let brief = -1, status = -1; const seen = [];
  for (const l of text.split('\n')) {
    if (!/^\s*\|/.test(l)) { brief = -1; continue; }
    const c = l.trim().replace(/^\||\|$/g, '').split('|').map((x) => x.trim());
    const head = c.findIndex((x) => /^brief$/i.test(x));
    if (head >= 0) { brief = head; status = c.findIndex((x) => /^status$/i.test(x)); continue; }
    if (brief >= 0 && status >= 0 && (c[brief] || '').split(/[\s,`]+/).includes(unit)) seen.push(/^(merged|done)\b/i.test(c[status] || ''));
  }
  return !seen.length ? null : seen.every(Boolean) ? true : seen.some(Boolean) ? 'part' : false;
}

// commits of a unit branch: { ahead: not in feat yet, own: it has or had commits of its own }
function branchState(root, branch, feat) {
  if (git(root, 'rev-parse', '--verify', '--quiet', `refs/heads/${branch}`).code) return null;
  if (!feat) return { ahead: null, own: null };
  const tip = git(root, 'rev-parse', `refs/heads/${branch}`).out;
  const ahead = Number(git(root, 'rev-list', '--count', `refs/heads/${feat}..refs/heads/${branch}`).out);
  if (ahead) return { ahead, own: true };
  // An unused branch also sits inside feat. Its tip is on feat's own line; a merged tip is beside it. After a
  // fast-forward merge both look the same, and only the branch's log shows the commits.
  const beside = !git(root, 'rev-list', '--first-parent', `refs/heads/${feat}`).out.split('\n').includes(tip);
  const log = git(root, 'reflog', 'show', '--format=%gs', `refs/heads/${branch}`);
  return { ahead: 0, own: beside || (!log.code && log.out.split('\n').some((l) => /^(commit|cherry-pick|revert)\b/.test(l))) };
}

/** The one next step: { action, why, run, who, also?, units?, note? }. `also`: work that is ready while the step waits for
 *  the user. Reads files and git only; starts and writes nothing. */
export function nextAction(slug, { repo = null, cfg = localConfig(), reg = load() } = {}) {
  const say = (action, why, run, who = 'coordinator', more = {}) => ({ action, why, run, who, ...more });
  const entry = reg.programs[slug];
  if (!repo && entry?.status === 'done') return say('nothing: the program is closed', `the registry says done${entry.ended ? ` since ${entry.ended}` : ''}`, null, 'nobody');
  const root = repo || entry?.repo || git(process.cwd(), 'rev-parse', '--show-toplevel').out;
  const lost = (what, why) => say(`find ${what}`, why, null);
  if (!root) return lost('the program', `${slug} is not in the registry and this folder is not a git repo`);
  if (!/^[\w.-]+$/.test(slug || '')) return lost('the program', `"${slug}" is not a program name`);
  if (!exists(root)) return lost('the repo', `${root} does not exist${entry ? '; the registry names it' : ''}`);
  if (git(root, 'rev-parse', '--git-dir').code) return lost('the repo', `${root} is not a git repo`);
  const docs = `docs/programs/${slug}`, at = (dir, cmd) => `cd ${q(dir)} && ${cmd}`;
  if (!exists(path.join(root, docs))) return lost('the program files', `missing: ${docs}/ in ${root}`);

  const status = readText(path.join(tasksDir(root, slug), 'status.md')).split('\n')[0];
  if (/^gate:\s*(closed|done)\b/i.test(status)) return say('nothing: the program is closed', `status.md says "${status.slice(0, 120)}"`, entry ? `${node('scripts/programs.mjs', 'done', slug)}   (the registry still has it as live)` : null, entry ? 'coordinator' : 'nobody');

  // the plan and its approval
  const prog = program(root, slug), open = prog.pending(), decided = prog.decisions(), review = at(root, node('review.mjs', slug));
  if (!prog.items().length && !open.missing.length) return lost('the plan files', `missing: ${docs}/modules/ (an older or unfinished layout), or ${docs}/plan.md from the kit template, so the approval cannot be read; use the program's own notes`);
  const names = open.list.map(([g, m]) => `${g}/${m}`), changed = names.filter((k) => decided[k]?.decision === 'Approved'), first = names.filter((k) => !changed.includes(k));
  const list = units(root, slug), talk = openQuestions(root, slug);
  // only a line that names a unit is that unit's question; people also keep notes in this file
  const lines = talk.filter((x) => !list.includes(x.unit)).length, other = lines ? `${lines} open line(s) in questions.md name no unit: read them` : null;
  const extra = [open.absent.length && `not written, fine if not needed: ${open.absent.join(', ')}`, ...prog.notes()].filter(Boolean).join('; ');
  const seen = [first.length && `waiting for approval: ${first.join(', ')}`, changed.length && `changed after approval: ${changed.join(', ')}`, other].filter(Boolean);
  if (open.missing.length) return say('finish the plan, then ask for one approval', [`not written: ${open.missing.join(', ')}`, ...seen].join('; '), names.length ? `${review}   (to review what is written)` : null);
  if (names.length) return say('send one notification, then wait for the approval', seen.join('; '), review, 'user approves', { note: extra });

  // the units
  if (!list.length) return lost('the briefs', `the plan is approved, but missing: ${docs}/briefs/<unit>.md`);
  const routing = loadRouting(), tasks = tasksDir(root, slug), tracker = readText(path.join(root, docs, 'tracker.md'));
  const has = (b) => !git(root, 'rev-parse', '--verify', '--quiet', `refs/heads/${b}`).code;
  const feat = has(`feat/${slug}`) ? `feat/${slug}` : null;
  const trees = git(root, 'worktree', 'list', '--porcelain').out.split('\n\n').map((b) => ({ dir: (b.match(/^worktree (.+)$/m) || [])[1], branch: (b.match(/^branch refs\/heads\/(.+)$/m) || [])[1] })).filter((x) => x.dir);
  const treeOf = (b) => trees.find((x) => x.branch === b)?.dir;
  const all = [];
  for (const unit of list) {
    let u; try { u = parseBrief(root, slug, unit, { routing, cfg }); } catch (e) { return lost('the fault in a brief', e.message); }
    const branch = `unit/${slug}/${unit}`, b = branchState(root, branch, feat), rows = tracked(tracker, unit), done = rows === true, run = runLog(root, slug, unit);
    const pidFile = path.join(tasks, 'running', unit), pid = exists(pidFile) ? Number(readText(pidFile)) : null;
    const x = { ...u, branch, b, rows, run };
    if (pid !== null && alive(pid)) x.state = 'running';
    else if (b && !feat && !done) { x.state = 'unclear'; x.why = `branch ${branch} exists, but feat/${slug} does not`; }
    else if (done && b?.ahead) { x.state = 'unclear'; x.why = `tracker.md says ${unit} is merged, but ${branch} has ${b.ahead} commit(s) that are not in ${feat}`; }
    else if (done || (b?.own && !b.ahead)) x.state = 'merged';
    else if (pid !== null) { x.state = 'unclear'; x.dead = true; x.why = `running/${unit} names a process that is gone, and the run left no result`; }
    else if (run.last === 'paused-over-budget') x.state = 'over budget';
    else if (run.last === 'owns-violation') x.state = 'outside its files';
    else if (run.last?.startsWith('no-start')) { x.state = 'could not start'; x.why = run.last.slice(9).trim() || 'no cause logged'; }
    else if (run.last === 'started') { x.state = 'in a visible session'; x.logged = true; x.info = !b ? 'no branch yet' : b.ahead ? `${b.ahead} commit(s) not in ${feat}` : 'no commits yet'; }
    else if (run.last?.startsWith('exit-') || run.last === 'failed') { x.state = 'failed'; x.step = escalate({ model: u.model, effort: u.effort }, run.failures, { routing, cfg }); }
    else if (run.last === 'finished' && b?.ahead) x.state = 'finished';
    else if (run.last) { x.state = 'unclear'; x.why = `tokens.log says ${unit} ${run.last}, but ${b ? `${branch} has no commits of its own` : `there is no branch ${branch} and tracker.md does not say merged`}`; }
    else if (u.owner.startsWith('person:')) x.state = `with ${u.owner.slice(7).trim()}`;
    else if (b) { x.state = 'in a visible session'; x.info = b.ahead ? `${b.ahead} commit(s) not in ${feat}` : 'no commits yet'; }
    else if (rows === 'part') { x.state = 'unclear'; x.why = `tracker.md says a part of ${unit} is merged, but there is no branch ${branch} and no run in tokens.log`; }
    else x.state = 'not started';
    all.push(x);
  }
  const groups = new Map(); for (const x of all) groups.set(x.state, [...(groups.get(x.state) || []), x.info ? `${x.unit} (${x.info})` : x.unit]);
  const stale = [...new Set(talk.filter((x) => all.some((y) => y.unit === x.unit && y.state === 'merged')).map((x) => x.unit))];
  const note = [!tracker && `missing: ${docs}/tracker.md`, stale.length && `merged, with open questions: ${stale.join(', ')}`, other].filter(Boolean).join('; ');
  const more = { units: [...groups].map(([k, v]) => `${k}: ${v.join(', ')}`).join('; '), note };
  const tell = (action, why, run, who) => say(action, why, run, who, more);
  const is = (s) => all.filter((x) => x.state === s), left = all.filter((x) => x.state !== 'merged');
  const worker = (u, ...a) => at(root, node('scripts/worker.mjs', slug, u, ...a));
  const health = peek(path.dirname(root), cfg), healthCmd = node('scripts/health.mjs', '--dir', q(path.dirname(root)));
  const pause = () => tell('start nothing; stop your units in the P12 order', `machine health pause: ${health.why.join('; ')}`, healthCmd);
  const hold = () => tell('start nothing; check again after a unit ends', `machine health hold: ${health.why.join('; ')}`, healthCmd);

  const late = is('merged').find((x) => x.rows === false || x.rows === 'part');
  const lateStep = () => tell(`run the affected tests and mark ${late.unit} merged in tracker.md`, `${late.branch} is in ${feat}, but tracker.md does not say so`, at(treeOf(feat) || root, node('scripts/test-changed.mjs')));

  // every step that is open now, the most urgent first
  function* steps() {
    const asks = talk.filter((x) => left.some((y) => y.unit === x.unit)), waits = new Set(asks.map((x) => x.unit));
    const free = (s) => is(s).filter((x) => !waits.has(x.unit));
    if (asks.length) {
      const u = all.find((x) => x.unit === asks[0].unit), text = `${u.unit} asks: ${asks[0].text}${u.state === 'could not start' ? `; its last start failed: ${u.why}` : ''}`, answer = worker(u.unit, '--answer', '"<text>"');
      if (u.state === 'running') yield tell('ask the user; send the answer when the unit ends', text, answer, 'user answers');
      else if (u.state === 'in a visible session') yield tell(`ask the user, give the answer to the session of ${u.unit}, then write [answered] after the dash of that line in questions.md`, text, null, 'user answers');
      else yield tell('ask the user, then send the answer', text, answer, 'user answers');
    }
    for (const x of free('over budget')) yield tell(`ask about ${x.unit}: continue, simplify or stop`, `it reached 150% of its ${x.tokens.toLocaleString('en')} token estimate`, `${worker(x.unit)}   (to continue)`, 'user decides');
    const failed = free('failed');
    for (const x of failed) if (x.step.action === 'park') yield tell(`ask about ${x.unit}: simplify, split or stop`, `failed ${x.run.failures} time(s); ${x.step.reason}`, null, 'user decides');
    for (const x of free('unclear')) yield tell(`look at ${x.unit}: the files disagree`, x.why, x.dead ? `${worker(x.unit)}   (after you look at its worktree)` : `git -C ${q(treeOf(x.branch) || root)} status`);
    for (const x of free('outside its files')) yield tell(`review or revert what ${x.unit} changed outside its files`, 'tokens.log says owns-violation', `git -C ${q(treeOf(x.branch) || root)} status`);
    for (const x of free('finished')) {
      const checker = x.floors.length ? `floor ${x.floors.join(', ')}` : x.tokens >= 250000 ? '250k tokens or more' : null;
      const dir = treeOf(x.branch);
      yield tell(`check ${x.unit} for duplicates, ${checker ? 'run the checker, ' : ''}merge it into ${feat}, run the affected tests, update the tracker`,
        `finished with ${x.b.ahead} commit(s) not in ${feat}; ${checker ? `P09 asks for the checker (${checker})` : 'P09 asks for no checker'}`,
        dir ? at(dir, node('dupcheck.mjs', '--base', feat)) : `git -C ${q(root)} log --oneline ${feat}..${x.branch}   (its worktree is gone)`);
    }
    if (late) yield lateStep();
    // the current wave is the first one with work left
    const wave = [...left].sort((a, b) => a.wave.localeCompare(b.wave, 'en', { numeric: true }))[0].wave;
    const stuck = free('could not start')[0], again = failed.find((x) => x.step.action !== 'park'), fresh = free('not started').find((x) => x.wave === wave);
    const vis = is('in a visible session'), busy = [...is('running'), ...vis], max = Number(cfg.maxParallel ?? 3), full = max > 0 && busy.length >= max;
    if ((stuck || again || fresh) && !full) {
      if (health.level === 'hold') yield { ...hold(), idle: true };
      else if (stuck) yield tell(`fix why ${stuck.unit} could not start, then start it again`, `${stuck.why}; the model did not run`, worker(stuck.unit));
      else if (again) yield tell(`${again.step.action === 'raise' ? 'raise one step and run' : 'retry'} ${again.unit}`, `${again.step.reason} (${again.run.last})`, worker(again.unit));
      else {
        const why = `approved; wave ${wave}; ${busy.length} unit(s) in work${max > 0 ? ` of ${max}` : ''}; ${fresh.model}/${fresh.effort}`;
        if (fresh.visible) yield tell(`start ${fresh.unit} in a visible session, then log the start`, `${why}: when that is above your own setting, start it with worker.mjs instead`, worker(fresh.unit, '--visible', 'started'));
        else yield tell(`start ${fresh.unit}`, why, worker(fresh.unit));
      }
    }
    if (vis.length) {
      const logged = vis.every((x) => x.logged), x = vis.find((y) => !y.logged) || vis[0];
      yield { ...tell(`${logged ? 'wait for' : 'check'} the visible session of ${vis.map((y) => y.unit).join(', ')}`, `${vis.map((y) => `${y.unit}: ${y.info}`).join('; ')}; ${logged ? 'it logs its own end' : `${x.unit} has no line in tokens.log, so the files cannot show if it is done`}`, `${worker(x.unit, '--visible', 'finished')}   (only if it ended and logged nothing)`), idle: true };
    }
    if (is('running').length) yield tell('wait for a unit to end', `running: ${is('running').map((x) => x.unit).join(', ')}`, null);
    const others = left.filter((x) => x.owner.startsWith('person:'));
    if (others.length) yield tell('ask the people who own the last units', others.map((x) => `${x.unit}: ${x.owner}`).join('; '), null);
  }
  if (left.length) {
    if (health.level === 'pause') return pause();
    const [first, ...rest] = steps();
    const also = first.who.startsWith('user') && rest.find((x) => x.who === 'coordinator' && x.run && !x.idle);
    return also ? { ...first, also } : first;
  }
  if (late) return lateStep();

  // all merged: gate, push, close
  const ref = feat ? `refs/heads/${feat}` : 'HEAD', tip = git(root, 'rev-parse', ref).out, short = tip.slice(0, 7);
  const where = feat ? `${feat} (${short})` : `HEAD (${short}; feat/${slug} is gone)`;
  if (!trees.some((x) => readStamp(x.dir)?.head === tip)) {
    if (health.level === 'pause') return pause();
    const dirs = new Set(trees.map((x) => path.basename(x.dir))), last = history(400).find((r) => r.kind === 'Full gate' && dirs.has(r.project));
    const dir = feat ? treeOf(feat) : root, side = path.join(cfg.worktreeRoot ? path.join(cfg.worktreeRoot, path.basename(root)) : `${root}-worktrees`, slug);
    const cmd = dir ? at(dir, node('scripts/gate.mjs')) : `git -C ${q(root)} worktree add ${q(side)} ${feat} && ${at(side, node('scripts/gate.mjs'))}`;
    if (last && !last.ok) return tell('fix the failed gate step, rerun only that step, then run the full gate once', `the last full gate in ${last.project} failed (${last.at.slice(0, 16)}); no pass on ${where}`, cmd);
    return tell('run one full gate', `all units are merged; no gate pass on ${where}`, cmd);
  }
  if (!git(root, 'branch', '-r', '--contains', tip).out) return tell('ask for the push', `the gate passed on ${where}; no remote branch has it`, null, 'user approves');
  return tell('record the lessons, run the consolidate skill, then close the program', `the gate passed on ${where} and it is pushed`, entry ? node('scripts/programs.mjs', 'done', slug) : null);
}
