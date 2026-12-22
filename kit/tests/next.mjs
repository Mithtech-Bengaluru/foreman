// Tests for `programs.mjs next` (one step per event of the orchestrate table), the answered questions and the next
// line of worker.mjs. Temp repos, a temp registry (FOREMAN_PROGRAMS) and a temp Claude folder only.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { KIT } from '../lib/common.mjs';
import { program } from '../lib/approvals.mjs';

export async function nextTests(t, tmp, baseEnv) {
  const T = path.join(fs.realpathSync(tmp), 'next'), cfg = path.join(T, 'claude'), slots = path.join(T, 'state', 'slots'), reg = path.join(T, 'programs.json');
  for (const d of [cfg, slots]) fs.mkdirSync(d, { recursive: true });
  const calm = { freePct: 50, swapMB: 0, load: 1, cores: 8, diskGB: 500 };
  const env = { ...baseEnv, CLAUDE_CONFIG_DIR: cfg, FOREMAN_SLOT_DIR: slots, FOREMAN_PROGRAMS: reg, FOREMAN_HEALTH_SAMPLE: JSON.stringify(calm) };
  const git = (cwd, ...a) => { const r = spawnSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...a], { cwd, encoding: 'utf8' }); return (r.stdout || '').trim(); };
  const write = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
  const add = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.appendFileSync(p, s); };
  const register = (o) => write(reg, JSON.stringify({ programs: o, resources: {} }));
  const script = (name, args, o = {}) => spawnSync(process.execPath, [path.join(KIT, 'scripts', name), ...args], { cwd: o.cwd || T, env: { ...env, ...o.env }, encoding: 'utf8', timeout: 60000 });
  const next = (slug = 'p', o) => { const r = script('programs.mjs', ['next', slug], o); return r.stdout + r.stderr; };
  const machine = (o) => ({ env: { FOREMAN_HEALTH_SAMPLE: JSON.stringify({ ...calm, ...o }) } });
  const ok = (name, text, ...res) => t(`next: ${name}`, res.every((re) => re.test(text)), text);

  // a repo with one program; briefs: { unit: text }
  let n = 0;
  const make = ({ briefs = { a: '- Wave: 1\n- Route: feature\n' }, approve = true, tracker = true } = {}) => {
    const root = path.join(T, `r${++n}`), prog = path.join(root, 'docs', 'programs', 'p'), tasks = path.join(root, '.claude', 'tasks', 'p');
    fs.mkdirSync(root); git(root, 'init', '-q', '-b', 'main');
    write(path.join(root, '.gitignore'), '.claude/tasks/\n');
    for (const f of ['G1.md', 'G2.html', 'G3.md']) write(path.join(prog, 'modules', 'm', f), `# ${f}\n`);
    for (const [u, b] of Object.entries(briefs)) write(path.join(prog, 'briefs', `${u}.md`), b);
    const rows = (status) => write(path.join(prog, 'tracker.md'), `| Req ID | Brief | Owner | Status |\n|---|---|---|---|\n${Object.keys(briefs).map((u) => `| R-${u} | ${u} | session | ${status[u] || 'planned'} |`).join('\n')}\n`);
    if (tracker) rows({});
    git(root, 'add', '-A'); git(root, 'commit', '-q', '-m', 'plan');
    if (approve) program(root, 'p').decide({ gate: 'ALL', module: '*', decision: 'Approved' });
    register({ p: { repo: root, status: 'live' } });
    const wt = (u) => path.join(`${root}-worktrees`, u);
    return { root, prog, tasks, rows, wt,
      feat: () => git(root, 'branch', 'feat/p'),
      branch: (u) => git(root, 'worktree', 'add', '-q', '-b', `unit/p/${u}`, wt(u), 'feat/p'),
      commit: (u) => { add(path.join(wt(u), `${u}.txt`), u); git(wt(u), 'add', '-A'); git(wt(u), 'commit', '-q', '-m', u); },
      merge: (u, ...how) => { if (!fs.existsSync(wt('feat'))) git(root, 'worktree', 'add', '-q', wt('feat'), 'feat/p'); git(wt('feat'), 'merge', '-q', ...how, `unit/p/${u}`); },
      log: (u, status) => add(path.join(tasks, 'tokens.log'), `x | ${u} | m | 1 tokens (est 0) | $0 | ${status}\n`),
      ask: (l) => add(path.join(tasks, 'questions.md'), `${l}\n`) };
  };

  // ---- incomplete and old programs ----
  register({ gone: { repo: path.join(T, 'nowhere'), status: 'live' }, over: { repo: T, status: 'done', ended: '2026-01-01' } });
  ok('a registered repo that is gone is named', next('gone'), /^next: find the repo/, /nowhere does not exist/);
  ok('a finished program needs nothing', next('over'), /the program is closed/);
  let r = make();
  register({ q: { repo: r.root, status: 'live' } });
  ok('missing program files are named', next('q'), /missing: docs\/programs\/q\//);
  write(path.join(r.root, 'docs', 'programs', 'q', 'plan.md'), 'x');
  ok('an older layout without modules is named, not guessed', next('q'), /missing: docs\/programs\/q\/modules\//, /run: none/);
  ok('a program that is not registered runs from its repo', next('p', { cwd: r.root }), /^next: start a\n/);
  write(path.join(r.tasks, 'status.md'), 'gate: closed (done)\n');
  ok('status.md can say the program is closed', next('p', { cwd: r.root }), /the program is closed/);
  r = make({ briefs: {} });
  ok('an approved plan without briefs names them', next(), /missing: docs\/programs\/p\/briefs\/<unit>\.md/);
  r = make({ briefs: { a: '- Route: nonsense\n' } });
  ok('a bad brief is named', next(), /bad Route\/Floor in brief a/);
  r = make({ tracker: false });
  ok('a missing tracker is a note, not a stop', next(), /^next: start a\n/, /note: missing: docs\/programs\/p\/tracker\.md/);

  // ---- approval ----
  r = make({ approve: false });
  ok('plan ready: notify, wait, the user approves', next(), /^next: send one notification, then wait/, /G1\/m, G2\/m, G3\/m/, /review\.mjs p\n/, /who: user approves/);
  program(r.root, 'p').decide({ gate: 'ALL', module: '*', decision: 'Approved' });
  ok('approved: start the unit', next(), /^next: start a\n/, /worker\.mjs p a\n/, /who: coordinator/);
  fs.appendFileSync(path.join(r.prog, 'modules', 'm', 'G3.md'), 'more\n');
  ok('a pack changed after approval waits again', next(), /changed after approval: G3\/m/, /who: user approves/);
  fs.rmSync(path.join(r.prog, 'modules', 'm', 'G3.md'));
  ok('a pack not written yet comes first', next(), /^next: finish the plan/, /not written: m\/G3\.md/);

  // ---- start, slots, waves, health ----
  r = make({ briefs: { a: '- Wave: 1\n', b: '- Wave: 1\n', c: '- Wave: 2\n' } }); r.feat();
  const pid = (u, p) => write(path.join(r.tasks, 'running', u), String(p));
  pid('a', process.pid);
  ok('a free slot starts the next unit of the wave', next(), /^next: start b\n/, /1 unit\(s\) in work of 3/, /running: a/);
  ok('hold starts nothing', next('p', machine({ freePct: 15 })), /^next: start nothing; check again/, /free memory 15%/, /health\.mjs/);
  ok('pause stops units in the P12 order', next('p', machine({ freePct: 5 })), /stop your units in the P12 order/);
  write(path.join(cfg, 'foreman.local.json'), '{"maxParallel":1}');
  ok('no free slot waits', next(), /^next: wait for a unit to end/, /running: a/);
  fs.rmSync(path.join(cfg, 'foreman.local.json'));
  pid('b', process.pid);
  ok('wave 2 waits for wave 1', next(), /^next: wait for a unit to end/, /not started: c/);
  const dead = spawnSync(process.execPath, ['-e', '0']).pid; pid('b', dead);
  ok('a dead process is named and its pid file stays', next(), /^next: look at b/, /process that is gone/);
  t('next: the stale pid file is not deleted', fs.existsSync(path.join(r.tasks, 'running', 'b')));
  r = make({ briefs: { a: '- Route: critical\n- Floor: money\n' } });
  ok('a critical unit starts in a visible session', next(), /^next: start a in a visible session/, /route\.mjs critical --floor money --label a --program p/);
  r = make({ briefs: { a: '- Owner: person: Sam\n' } });
  ok('a unit of a person is not started', next(), /^next: ask the people/, /a: person: Sam/);

  // ---- questions, limits, failures ----
  r = make(); r.feat(); r.branch('a'); r.log('a', 'finished');
  r.ask('- [review][G1][m] looks fine'); r.ask('- [answered] [a] old one?'); r.ask('- [a] which colour? (options: A / B)');
  ok('an open question goes to the user', next(), /^next: ask the user, then send the answer/, /a asks: which colour\?/, /worker\.mjs p a --answer "<text>"/, /who: user answers/);
  const pend = JSON.parse(script('programs.mjs', ['pending', '--json']).stdout).programs[0];
  t('programs pending counts only open questions', pend.questions === 2, JSON.stringify(pend));
  r = make(); r.feat(); r.branch('a'); r.ask('- [a] which colour?');
  ok('a question of a visible session goes back to that session', next(), /give the answer to the session of a/, /run: none/);
  r = make(); r.log('a', 'paused-over-budget');
  ok('token limit: the user decides', next(), /^next: ask about a: continue, simplify or stop/, /who: user decides/);
  r = make(); r.log('a', 'exit-1');
  ok('first failure: retry', next(), /^next: retry a\n/, /worker\.mjs p a\n/);
  r.log('a', 'exit-1');
  ok('second failure: raise one step', next(), /^next: raise one step and run a\n/);
  for (let i = 0; i < 9; i++) r.log('a', 'exit-1');
  ok('end of the ladder: the user decides', next(), /^next: ask about a: simplify, split or stop/, /who: user decides/);
  r = make(); r.log('a', 'owns-violation');
  ok('files outside owns come before a merge', next(), /changed outside its files/);

  // ---- done, merged, gate, push, close ----
  r = make({ briefs: { a: '- Floor: money\n', b: '- Route: feature\n' } }); r.feat(); r.branch('a'); r.branch('b');
  ok('a unit branch without commits is not merged', next(), /^next: check the session of a, b/, /a: no commits yet/);
  r.commit('a');
  ok('a visible session shows its branch state', next(), /a: 1 commit\(s\) not in feat\/p/, /leaves no log/);
  r.log('a', 'finished');
  ok('unit done: duplicates, checker for a floor, merge, tests, tracker', next(), /^next: check a for duplicates, run the checker, merge it into feat\/p, run the affected tests, update the tracker/, /floor money/, /dupcheck\.mjs --base feat\/p/);
  r.merge('a', '--ff-only');
  ok('merged by fast-forward: the tracker is next', next(), /^next: run the affected tests and mark a merged in tracker\.md/, /test-changed\.mjs/, /merged: a/);
  r.rows({ a: 'merged' }); r.commit('b'); r.log('b', 'finished');
  ok('no checker without a floor', next(), /^next: check b for duplicates, merge it/, /no checker/);
  r.merge('b', '--no-ff', '-m', 'merge b');
  ok('merged with a merge commit is seen', next(), /mark b merged/);
  r.commit('a');
  ok('tracker and branch that disagree are named', next(), /^next: look at a: the files disagree/, /1 commit\(s\) that are not in feat\/p/);
  git(r.wt('a'), 'reset', '-q', '--hard', 'HEAD~1'); r.rows({ a: 'merged', b: 'merged+checked' });
  const feat = r.wt('feat');
  ok('all merged: one full gate, in the checkout of feat', next(), /^next: run one full gate/, /worktrees\/feat && node .*gate\.mjs/);
  add(path.join(cfg, 'foreman', 'runs.jsonl'), `${JSON.stringify({ at: new Date().toISOString(), kind: 'Full gate', project: 'feat', ok: false })}\n`);
  ok('a failed gate: fix the step first', next(), /^next: fix the failed gate step/);
  const g = script('gate.mjs', ['--gate', 'node -e 0'], { cwd: feat });
  ok('gate passed: ask for the push', next() + g.stderr, /^next: ask for the push/, /run: none/, /who: user approves/);
  const bare = path.join(T, 'remote.git'); git(T, 'init', '-q', '--bare', bare);
  git(r.root, 'remote', 'add', 'origin', bare); git(r.root, 'push', '-q', 'origin', 'feat/p');
  ok('pushed: lessons, consolidate, close', next(), /^next: record the lessons, run the consolidate skill, then close/, /programs\.mjs done p/);
  git(feat, 'commit', '-q', '--allow-empty', '-m', 'later');
  ok('a commit after the gate needs a new gate', next(), /full gate/);
  r = make(); r.log('a', 'finished');
  ok('a finished unit without a branch or a tracker mark is named', next(), /^next: look at a: the files disagree/, /there is no branch unit\/p\/a/);

  // ---- writes nothing ----
  const print = () => { const h = crypto.createHash('sha1'); const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) { const p = path.join(d, e.name); h.update(`${p} ${fs.statSync(p).mtimeMs}\n`); if (e.isDirectory()) walk(p); else h.update(fs.readFileSync(p)); } }; walk(T); return h.digest('hex'); };
  r = make({ briefs: { a: '- Wave: 1\n', b: '- Wave: 1\n' } }); r.feat(); r.branch('a'); r.commit('a'); r.log('a', 'finished'); r.ask('- [b] ok?');
  write(path.join(r.tasks, 'running', 'b'), String(dead));
  const before = print(), all = [next(), next('p', machine({ freePct: 5 })), next('nothing-here'), script('programs.mjs', ['pending']).stdout];
  t('next writes nothing: repo, git folder, registry, Claude folder and health state', all[0].startsWith('next: ') && print() === before, all.join('\n'));

  // ---- worker.mjs ----
  if (process.platform !== 'win32') {
    r = make(); r.ask('- [a] which colour?\n- [b] not mine?');
    const bin = path.join(T, 'bin');
    write(path.join(bin, 'claude'), '#!/bin/sh\necho a > a.txt; git add a.txt; git -c user.email=a@b.c -c user.name=t commit -q -m a\necho \'{"type":"result","result":"a | done | ok | 1 | none"}\'\n'); fs.chmodSync(path.join(bin, 'claude'), 0o755);
    write(path.join(r.prog, 'briefs', 'a.md'), '- Route: light\n\n```owns\n**\n```\n');
    const run = (...a) => script('worker.mjs', ['p', 'a', ...a], { cwd: r.root, env: { PATH: `${bin}${path.delimiter}${env.PATH}` } });
    write(path.join(cfg, 'foreman.local.json'), '{"minFreeGB":0}');
    run('--answer', 'blue', '--dry-run');
    const file = () => fs.readFileSync(path.join(r.tasks, 'questions.md'), 'utf8');
    t('worker --answer --dry-run leaves the question open', file().startsWith('- [a] which'), file());
    const w = run('--answer', 'blue');
    t('worker --answer marks only the questions of that unit', file() === '- [answered] [a] which colour?\n- [b] not mine?\n', file());
    t('worker prints the next action below its result line', /^a \| done \| ok \| 1 \| none\nnext: check a for duplicates/.test(w.stdout), w.stdout + w.stderr);
  }
}
