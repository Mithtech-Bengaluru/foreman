// The one plan file per program (plan.mjs, approvals.mjs, review.mjs), the kinds of questions and the ask-hint hook.
// Temp folders only; every name is invented.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync, spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { KIT } from '../lib/common.mjs';
import { program } from '../lib/approvals.mjs';
import { requirements, listed, planNotes, wordCount } from '../lib/plan.mjs';
import { questionKind, kindsOf } from '../lib/questions.mjs';

export async function planningTests(t, tmp, baseEnv) {
  const T = path.join(fs.realpathSync(tmp), 'planning'), cfg = path.join(T, 'claude'); fs.mkdirSync(cfg, { recursive: true });
  const reg = path.join(T, 'programs.json'), env = { ...baseEnv, CLAUDE_CONFIG_DIR: cfg, FOREMAN_PROGRAMS: reg, FOREMAN_SLOT_DIR: path.join(T, 'slots'), FOREMAN_HEALTH_SAMPLE: JSON.stringify({ freePct: 50, swapMB: 0, load: 1, cores: 8, diskGB: 500 }) };
  const write = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
  const throws = (f, re) => { try { f(); return false; } catch (e) { return re.test(e.message); } };
  let n = 0;
  const make = (files) => {
    const root = path.join(T, `r${++n}`), prog = path.join(root, 'docs', 'programs', 'p'); fs.mkdirSync(prog, { recursive: true });
    spawnSync('git', ['init', '-q', root]);
    for (const [f, s] of Object.entries(files)) write(path.join(prog, f), s);
    write(reg, JSON.stringify({ programs: { p: { repo: root, status: 'live' } }, resources: {} }));
    return { root, prog, p: program(root, 'p') };
  };
  const all = { gate: 'ALL', module: '*', decision: 'Approved' };
  const next = () => { const r = spawnSync(process.execPath, [path.join(KIT, 'scripts', 'programs.mjs'), 'next', 'p'], { cwd: T, env, encoding: 'utf8' }); return r.stdout + r.stderr; };
  const waiting = () => JSON.parse(spawnSync(process.execPath, [path.join(KIT, 'scripts', 'programs.mjs'), 'pending', '--json'], { cwd: T, env, encoding: 'utf8' }).stdout).programs[0].waiting.join();
  const MARK = '<!-- foreman-plan: 1 -->\n', head = '| ID | Requirement | Where | Reuse | Features | Reason |\n|---|---|---|---|---|---|\n';

  // ---- the template and the table ----
  const tpl = fs.readFileSync(path.join(KIT, 'templates', 'plan.md'), 'utf8');
  t('plan: the template has the marker, lists no file and has no filled row', tpl.startsWith(MARK) && !listed(tpl).length && !requirements(tpl).length);
  const cols = '| ID | Requirement | Where | Reuse | Features | Reason |';
  t('plan: the mini pack uses the same table', tpl.includes(cols) && fs.readFileSync(path.join(KIT, 'templates', 'pack.md'), 'utf8').includes(cols));
  const rows = requirements(`${head}| R-1 | Import | apps/a | Use | file-import, job-run | ready |\n| R-2 | Codes | web | | | |\n\n| Unit | Wave |\n|---|---|\n| a | 1 |\n`);
  t('plan: a row holds where, reuse and several features; an empty mark stays visible', rows.length === 2 && rows[0].features.join() === 'file-import,job-run' && rows[0].reuse === 'use' && rows[0].where === 'apps/a' && rows[1].reuse === '' && !rows[1].features.length, JSON.stringify(rows));
  const brief = fs.readFileSync(path.join(KIT, 'templates', 'brief.md'), 'utf8');
  t('brief: one marked block for the features to use', brief.split('<!-- features:start -->').length === 2 && brief.split('<!-- features:end -->').length === 2 && brief.indexOf('features:start') < brief.indexOf('features:end'));

  // ---- a program with only a plan ----
  let r = make({ 'plan.md': `${MARK}# Plan\n${head}| R-1 | x | a | new | | |\n| R-2 | y | a | | | |\n` });
  t('plan only: waits for one approval', /^next: send one notification, then wait/.test(next()) && /PLAN\/program/.test(next()) && waiting() === 'PLAN/program', next());
  t('plan only: the notes are shown and do not block', /no reuse mark \(use, extend or new\): R-2/.test(next()) && /"new" without a reason: R-1/.test(next()) && /Worth a look/.test(r.p.page()));
  r.p.decide(all);
  t('plan only: one approval is enough', !r.p.pending().list.length && !r.p.pending().missing.length && waiting() === '' && /missing: docs\/programs\/p\/briefs/.test(next()), next());
  t('plan only: nothing is left to approve', throws(() => r.p.decide(all), /nothing to approve/));
  fs.appendFileSync(path.join(r.prog, 'plan.md'), 'more\n');
  t('plan only: a changed plan waits again', /changed after approval: PLAN\/program/.test(next()));

  // ---- a plan with files ----
  r = make({ 'plan.md': `${MARK}Wireframe: \`modules/m/G2.html\`\n<!-- for example modules/z/G1.md -->\n` });
  t('plan with files: a listed file that is missing is named and blocks', /^next: finish the plan/.test(next()) && /not written: m\/G2\.html/.test(next()) && throws(() => r.p.decide(all), /not written yet: m\/G2\.html/), next());
  write(path.join(r.prog, 'modules', 'm', 'G2.html'), '<p>x</p>');
  t('plan with files: the page shows the plan and the wireframe, and one approval covers both', /<h3>Plan /.test(r.p.page()) && /<iframe/.test(r.p.page()) && /Approve everything \(2\)/.test(r.p.page()));
  r.p.decide(all);
  t('plan with files: approved, a G2 without a G1', !r.p.pending().list.length && /\| PLAN \| program \| plan\.md@\w{8} \| Approved/.test(fs.readFileSync(path.join(r.prog, 'approvals.md'), 'utf8')) && /\| G2 \| m \| G2\.html@/.test(fs.readFileSync(path.join(r.prog, 'approvals.md'), 'utf8')));
  t('review: a wrong gate or module is refused', throws(() => r.p.decide({ gate: 'PLAN', module: 'm', decision: 'Approved' }), /bad request/) && throws(() => r.p.decide({ gate: 'G2', module: '../x', decision: 'Approved' }), /bad request/) && throws(() => r.p.decide({ gate: 'G9', module: 'm', decision: 'Approved' }), /bad request/));

  // ---- older programs ----
  r = make({ 'plan.md': '# Plan of an older program\n', 'modules/m/G1.md': 'a', 'modules/m/G2.html': 'b', 'modules/m/G3.md': 'c', 'briefs/a.md': '- Wave: 1\n', 'tracker.md': 'x' });
  t('older program: its plan.md is no new gate', r.p.items().length === 3 && !/<h3>Plan /.test(r.p.page()) && waiting() === 'G1/m');
  for (const g of ['G1', 'G2', 'G3']) r.p.decide({ gate: g, module: 'm', decision: 'Approved' });
  t('older program: its three approvals stay valid', !r.p.pending().list.length && waiting() === '' && /^next: start a/.test(next()), next());
  t('older program: long files give no notes', (write(path.join(r.prog, 'briefs', 'a.md'), `- Wave: 1\n${'word '.repeat(900)}`), planNotes(r.prog).length === 0));
  r = make({ 'modules/m/G1.md': 'a', 'modules/m/G3.md': 'c' });
  t('older program: a module without a wireframe can be approved, and the gap is shown', /not written, fine if not needed: m\/G2\.html/.test(next()) && (r.p.decide(all), !r.p.pending().list.length), next());
  r = make({ 'plan.md': '# Notes\n' });
  t('empty program: nothing to approve', throws(() => r.p.decide(all), /nothing to approve/) && /^next: find the plan files/.test(next()) && /Nothing to approve yet/.test(r.p.page()), next());
  fs.mkdirSync(path.join(r.prog, 'modules', 'm'), { recursive: true });
  t('empty module: its pack is asked for', throws(() => r.p.decide(all), /not written yet: m\/G1\.md/));

  // ---- length: a note only ----
  r = make({ 'plan.md': `${MARK}${'word '.repeat(1001)}`, 'modules/m/G1.md': 'word '.repeat(601), 'briefs/a.md': 'word '.repeat(600) });
  const notes = planNotes(r.prog).join('\n');
  t('length: plan and note over the limit are named, a brief at the limit is not', /plan\.md has 1001 words/.test(notes) && /G1\.md has 601 words/.test(notes) && !/briefs/.test(notes) && wordCount('a - <!-- b c --> d') === 2, notes);
  const srv = spawn(process.execPath, [path.join(KIT, 'review.mjs'), 'p', '--port', String(41000 + (process.pid % 20000))], { cwd: r.root, env, stdio: ['ignore', 'pipe', 'ignore'] });
  const said = await new Promise((ok) => { let o = ''; srv.stdout.on('data', (x) => { o += x; if (/601/.test(o)) ok(o); }); setTimeout(() => ok(o), 5000); }); srv.kill();
  t('length: review.mjs prints the note and serves the page all the same', /review page: http/.test(said) && /note: plan\.md has 1001 words/.test(said), said);
  const nx = spawnSync(process.execPath, [path.join(KIT, 'scripts', 'programs.mjs'), 'next', 'p'], { cwd: T, env, encoding: 'utf8' });
  t('length: the exit code does not change', nx.status === 0 && /1001 words/.test(nx.stdout), nx.stdout);

  // ---- the kinds of questions ----
  const q = (question, ...labels) => ({ question, options: labels.map((label) => ({ label })) });
  const kinds = [
    ['merge', q('Merge local main into my unit branch? Rule E07 needs your yes.', 'Yes, merge', 'No')],
    ['merge', q('May I merge the wave 1 branches? Nothing is pushed.', 'Merge locally (Recommended)', 'Wait')],
    ['look', q('The order form now uses library parts (page sent). One visible change: taller rows. Merge it?', 'Merge (Recommended)', 'Change something')],
    ['look', q('Three dialogs moved to TonalDepth. Do you approve them as shown?', 'Approve', 'Change something')],
    ['small', q('The sheet goes 601 B over its 3,550 B cap. How should it fit?', 'Raise it', 'Trim')],
    ['ask', q('Merge and push main?', 'Yes, merge and push', 'No')],
    ['ask', q('Merge the branch and migrate the site?', 'Merge', 'Not yet')],
    ['ask', q('Approve this page on TonalDepth parts? It shows invoices to a new role.', 'Approve', 'Change')],
    ['ask', q('Delete the old branch?', 'Delete', 'Keep')],
    ['ask', q('Add this dependency?', 'Yes', 'No')],
    ['ask', q('Merge the unapproved look into main?', 'Merge', 'Keep apart')],
    ['other', q('Do you approve this wireframe for the TonalDepth page?', 'Approve', 'Change')],
    ['other', q('Which name fits?', 'Catalog', 'Pricebook')],
    ['other', q('Keep both settings or merge?', 'Keep both', 'Merge into one')],
  ];
  const wrong = kinds.filter(([k, x]) => questionKind(x) !== k).map(([k, x]) => `${x.question} -> ${questionKind(x)}, not ${k}`);
  t('questions: kinds, and "always ask" topics win', !wrong.length, wrong.join(' | '));
  t('questions: odd input gives no error', kindsOf(null).length === 0 && kindsOf({ questions: 'x' }).length === 0 && kindsOf({ questions: [null, {}, { question: 5, options: 'x' }] }).join() === 'other,other,other');

  // ---- the hook: a line at most, never a block, nothing stored ----
  const hook = (input) => spawnSync(process.execPath, [path.join(KIT, 'hooks', 'ask-hint.mjs')], { input: typeof input === 'string' ? input : JSON.stringify(input), env, encoding: 'utf8' });
  const askd = (...questions) => hook({ tool_name: 'AskUserQuestion', session_id: 's', tool_input: { questions } });
  const before = fs.readdirSync(cfg).join(), hit = askd(kinds[0][1], kinds[2][1]); let out = {}; try { out = JSON.parse(hit.stdout).hookSpecificOutput; } catch { /* checked below */ }
  t('ask-hint: a covered question gets one line and no decision', hit.status === 0 && out.hookEventName === 'PreToolUse' && /E07, P09/.test(out.additionalContext) && /U01/.test(out.additionalContext) && !('permissionDecision' in out), hit.stdout);
  t('ask-hint: it repeats no question text and stores nothing', !/order form|local main/.test(hit.stdout) && fs.readdirSync(cfg).join() === before);
  t('ask-hint: silent on "always ask" topics and real choices', kinds.filter(([k]) => k === 'ask' || k === 'other').every(([, x]) => { const h = askd(x); return h.status === 0 && h.stdout === ''; }));
  t('ask-hint: silent for other tools; broken input never blocks', hook({ tool_name: 'Bash', tool_input: {} }).stdout === '' && ['not json', '', '{"tool_name":"AskUserQuestion"}'].every((x) => { const h = hook(x); return h.status === 0 && h.stdout === ''; }));
  const m = JSON.parse(fs.readFileSync(path.join(KIT, 'hooks', 'hooks.json'), 'utf8')).hooks.PreToolUse.find((g) => g.hooks.some((h) => /ask-hint/.test(h.command)));
  t('ask-hint: hooks.json runs it for AskUserQuestion only', m?.matcher === 'AskUserQuestion');

  // ---- insights counts the kinds, without text ----
  const at = (s) => new Date(Date.now() - 3600e3 + s * 1000).toISOString(), line = (o) => JSON.stringify(o);
  write(path.join(cfg, 'projects', '-x', 's.jsonl'), [
    line({ type: 'assistant', timestamp: at(0), message: { content: [{ type: 'tool_use', id: 'q1', name: 'AskUserQuestion', input: { questions: [kinds[0][1], kinds[4][1]] } }] } }),
    line({ type: 'user', timestamp: at(1200), message: { content: [{ type: 'tool_result', tool_use_id: 'q1', content: 'ok' }] } })].join('\n'));
  const js = `import(${JSON.stringify(pathToFileURL(path.join(KIT, 'lib', 'insights.mjs')).href)}).then(async (m) => console.log(JSON.stringify((await m.insights(1)).questions)))`;
  const ins = spawnSync(process.execPath, ['-e', js], { env, encoding: 'utf8' }).stdout; let iq = {}; try { iq = JSON.parse(ins); } catch { /* checked below */ }
  t('insights: one prompt, two kinds, the wait shared, no question text', iq.n === 1 && iq.long === 1 && iq.kinds?.length === 2 && iq.kinds.every((k) => k.n === 1 && k.hours === 0.2) && !/3,550|local main/.test(ins), ins);
}
