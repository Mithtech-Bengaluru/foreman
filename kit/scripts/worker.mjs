#!/usr/bin/env node
// Starts one worker session for a unit (run by the orchestrator, from the project root).
//   node kit/scripts/worker.mjs <slug> --plan               table of all units (starts nothing)
//   node kit/scripts/worker.mjs <slug> <unit> [--dry-run]   worktree + owns.txt + claude -p
//   node kit/scripts/worker.mjs <slug> <unit> --answer "<text>"   resume the unit with an answer; marks its questions answered
//   node kit/scripts/worker.mjs <slug> <unit> --visible started|finished|failed   log a visible session; starts nothing
//   node kit/scripts/worker.mjs <slug> <unit> --merged      after the unit merged: delete its build output folders
// At most 3 units at once by default (`maxParallel`, 0 = no cap; rule P16); heavy jobs queue on machine-wide slots (P01).
// A unit never starts twice (P05), never when the drive is below `minFreeGB`, and never when the
// machine health is at hold or pause (P12).
// Model/effort come from lib/route.mjs: the brief's `Route:` line (a route id, or legacy model/effort) and `Floor:` line.
// A unit that failed before is escalated by the ladder (retry once, raise one step, then park). A run that used no
// tokens never started (login, usage limit, no claude command): it is logged as no-start and raises nothing.
// After a unit ends it prints the program's next action (`programs.mjs next`) below the result line.
// Usage is summed from stream-json; the unit is paused at 150% of its token estimate.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { KIT, readText, readJSON, exists, git, localConfig, IS_WIN, winQuote } from '../lib/common.mjs';
import { loadRouting, escalate, logRoute } from '../lib/route.mjs';
import { parseBrief, briefsDir, tasksDir, units as unitNames, runLog, logRun, markAnswered } from '../lib/brief.mjs';
import { nextAction, showNext } from '../lib/programs.mjs';
import { diskCheck } from '../lib/slots.mjs';
import { check as healthCheck } from '../lib/health.mjs';
import { strayFiles } from '../lib/guard.mjs';

const [slug, unitArg, ...rest] = process.argv.slice(2);
const flag = (k) => rest.includes(k) || unitArg === k;
const val = (k) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : null; };
let root = git(process.cwd(), 'rev-parse', '--show-toplevel').out;
// a visible session logs from its own worktree; the log lives in the main checkout
if (root && flag('--visible') && git(root, 'rev-parse', '--abbrev-ref', 'HEAD').out.startsWith(`unit/${slug}/`)) root = (git(root, 'worktree', 'list', '--porcelain').out.match(/^worktree (.+)$/m) || [])[1] || root;
if (!slug || !root) { console.error('usage: node kit/scripts/worker.mjs <slug> (<unit>|--plan) [--dry-run] [--answer text]'); process.exit(2); }
const cfg = localConfig();
const maxPar = Number(cfg.maxParallel ?? 3);
const routing = loadRouting();
const tasks = tasksDir(root, slug);

const parse = (unit) => { try { return parseBrief(root, slug, unit, { routing, cfg }); } catch (e) { console.error(e.message); process.exit(2); } };

if (flag('--plan')) {
  const units = unitNames(root, slug).map(parse);
  console.log('| Unit | Wave | Owned files | Model/effort | Reason | Token estimate | Owner |\n|---|---|---|---|---|---|---|');
  for (const u of units) console.log(`| ${u.unit} | ${u.wave} | ${u.owns.join('<br>')} | ${u.model}/${u.effort} | ${u.reason} | ${u.tokens.toLocaleString('en')} | ${u.owner} |`);
  console.log(`\n${units.length} unit(s), ${units.reduce((a, u) => a + u.tokens, 0).toLocaleString('en')} tokens estimated. No session started. Max parallel: ${maxPar || 'no cap'}.`);
  process.exit(0);
}

const u = parse(unitArg);
if (u.owner.startsWith('person:')) { console.log(`${u.unit} | blocked | assigned to ${u.owner}; give them docs/programs/${slug}/briefs/${u.unit}.md | 0 | none`); process.exit(0); }

// parallel limit
const running = path.join(tasks, 'running');
fs.mkdirSync(running, { recursive: true });
const live = fs.readdirSync(running).filter((f) => { try { process.kill(Number(readText(path.join(running, f))), 0); return true; } catch { fs.rmSync(path.join(running, f), { force: true }); return false; } });
const wtRoot = cfg.worktreeRoot ? path.join(cfg.worktreeRoot, path.basename(root)) : `${root}-worktrees`;
const branch = `unit/${slug}/${u.unit}`; // from feat/<slug>
// two programs can both have a unit "api": the folder names the program too. A folder made before 3.5.3 stays in use.
const branchAt = (d) => (exists(d) ? git(d, 'symbolic-ref', '--quiet', '--short', 'HEAD').out : '');
const oldWt = path.join(wtRoot, u.unit);
const wt = branchAt(oldWt) === branch ? oldWt : path.join(wtRoot, `${slug}--${u.unit}`);
if (flag('--merged')) {
  // delete the unit's own build output (Rust target folders hold a CACHEDIR.TAG); tidy.mjs removes the worktree later
  const gone = [];
  const walk = (d, depth) => { if (depth > 3 || !exists(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (!e.isDirectory() || e.name === '.git' || e.name === 'node_modules') continue; const p = path.join(d, e.name); if (e.name === 'target' && exists(path.join(p, 'CACHEDIR.TAG'))) { fs.rmSync(p, { recursive: true, force: true }); gone.push(path.relative(wt, p).split(path.sep).join('/')); } else walk(p, depth + 1); } };
  walk(wt, 0);
  console.log(`${u.unit} | done | build output removed: ${gone.join(', ') || 'none'} | 0 | none`);
  process.exit(0);
}
const inSession = runLog(root, slug, u.unit).last === 'started';
if (flag('--visible')) {
  const status = val('--visible');
  if (!['started', 'finished', 'failed'].includes(status)) { console.error('usage: --visible started|finished|failed'); process.exit(2); }
  if (status === 'started' && (inSession || live.includes(u.unit))) { console.log(`${u.unit} | blocked | already running; never start a second session for one unit (P05) | 0 | none`); process.exit(1); }
  logRun(root, slug, u.unit, { setting: 'visible', estimate: u.tokens, status });
  console.log(`${u.unit} | ${{ started: 'running', finished: 'done', failed: 'blocked' }[status]} | visible session ${status} | 0 | none`);
  process.exit(0);
}
if (inSession) { console.log(`${u.unit} | blocked | already running in a visible session (P05); if that session is gone, run --visible failed first | 0 | none`); process.exit(0); }
if (live.includes(u.unit)) { console.log(`${u.unit} | blocked | already running; never start a second session for one unit (P05) | 0 | none`); process.exit(0); }
if (maxPar > 0 && live.length >= maxPar && !live.includes(u.unit)) { console.log(`${u.unit} | blocked | ${live.length} units running (max ${maxPar}); start it after one finishes | 0 | none`); process.exit(0); }
const disk = diskCheck(path.dirname(root), cfg);
if (!disk.ok) { console.log(`${u.unit} | blocked | ${disk.free} GB free, below the ${disk.floor} GB floor; delete merged units' build output first | 0 | disk`); process.exit(0); }
const health = healthCheck(path.dirname(root), cfg);
if (health.code > 0) { console.log(`${u.unit} | blocked | machine health ${health.level}: ${health.why.join('; ')} (P12); queue the unit and check again after a unit ends | 0 | health`); process.exit(0); }

// never start a unit in a folder that holds other work
if (exists(wt) && branchAt(wt) !== branch) { console.log(`${u.unit} | blocked | ${wt} is not on ${branch} (it is on ${branchAt(wt) || 'no branch'}); move or remove that folder first | 0 | worktree`); process.exit(0); }
// stop rule as code: failed runs of this unit (since its last finish) -> retry once, raise one step, then park
const { failures } = runLog(root, slug, u.unit);
const base = { model: u.model, effort: u.effort };
const esc = escalate(base, failures, { routing, cfg });
if (esc.action === 'park') { console.log(`${u.unit} | blocked | failed ${failures} time(s); ${esc.reason}; ask: simplify, split or stop | 0 | escalation`); process.exit(0); }
const model = esc.model; u.effort = esc.effort;
if (failures) u.reason = `${u.reason}; ${esc.reason}`;
const promptFile = path.join(KIT, 'agents', 'worker.md');
const prompt = `You are the worker for unit "${u.unit}" of program "${slug}". Your brief: .claude/tasks/${slug}/brief.md (copied from docs/programs/${slug}/briefs/${u.unit}.md). `
  + `Contracts (read-only): ${u.contracts.join(', ') || 'none'}. Write questions to .claude/tasks/${slug}/questions.md. `
  + `Commit early: make a first commit within your first few steps, then commit as you go.`
  + (val('--answer') ? `\nAnswer from the user to your earlier question: ${val('--answer')}\nContinue the unit.` : '');
// Windows runs claude (a .cmd shim) through cmd.exe, which ends an argument at a newline: pass the
// multi-line worker prompt as a file there, and keep the one-line prompt on one line.
const sysText = readText(promptFile).replace(/^---[\s\S]*?---\n/, '');
const sysFile = path.join(wt, '.claude', 'tasks', slug, 'worker-system.md');
const cmd = ['-p', IS_WIN ? prompt.replace(/\r?\n/g, ' ') : prompt, '--model', model, '--effort', u.effort, '--permission-mode', 'bypassPermissions', '--output-format', 'stream-json', '--verbose',
  ...(IS_WIN ? ['--append-system-prompt-file', sysFile] : ['--append-system-prompt', sysText])];
// lean start: no MCP servers and no Chrome for headless workers unless the local config turns it off
if (cfg.leanWorkers !== false) cmd.push('--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}', '--no-chrome');
if (flag('--dry-run')) { console.log(`routing ${model}/${u.effort}: ${u.reason}\nworktree ${wt} (branch ${branch})\nclaude ${cmd.slice(0, 1).join(' ')} "<prompt>" ${cmd.slice(2, 11).join(' ')} --append-system-prompt <worker agent>`); process.exit(0); }

if (!exists(wt)) {
  if (git(root, 'rev-parse', '--verify', `feat/${slug}`).code !== 0) git(root, 'branch', `feat/${slug}`);
  const r = git(root, 'worktree', 'add', '-b', branch, wt, `feat/${slug}`);
  if (r.code !== 0 && git(root, 'worktree', 'add', wt, branch).code !== 0) { console.error(r.err); process.exit(1); }
}
const common = path.resolve(root, git(root, 'rev-parse', '--git-common-dir').out);
const excl = path.join(common, 'info', 'exclude');
if (!readText(excl).includes('.claude/owns.txt')) fs.appendFileSync(excl, '\n.claude/owns.txt\n.claude/tasks/\n');
fs.mkdirSync(path.join(wt, '.claude', 'tasks', slug), { recursive: true });
fs.writeFileSync(path.join(wt, '.claude', 'owns.txt'), u.owns.concat(u.contracts.map((c) => `contract:${c}`)).join('\n') + '\n');
fs.copyFileSync(path.join(briefsDir(root, slug), `${u.unit}.md`), path.join(wt, '.claude', 'tasks', slug, 'brief.md'));

logRoute({ cwd: root, program: slug, label: u.unit, model, effort: u.effort, reason: u.reason });
// the unit's own changes start where its branch left the program branch (covers earlier runs too)
const startHead = git(wt, 'rev-parse', 'HEAD').out;
const unitBase = () => git(wt, 'merge-base', 'HEAD', `feat/${slug}`).out || startHead;
// own build folder and capped build jobs per worktree (P02); the unit name for slot labels
const childEnv = { ...process.env, CARGO_TARGET_DIR: path.join(wt, 'target'), CARGO_BUILD_JOBS: process.env.CARGO_BUILD_JOBS || '4', FOREMAN_UNIT: u.unit, FOREMAN_PROGRAM: slug };
if (IS_WIN) fs.writeFileSync(sysFile, sysText);
const child = spawn('claude', IS_WIN ? cmd.map(winQuote) : cmd, { cwd: wt, shell: IS_WIN, stdio: ['ignore', 'pipe', 'pipe'], env: childEnv });
if (child.pid) fs.writeFileSync(path.join(running, u.unit), String(child.pid));
// the unit has the answer once the model runs; after a failed start the question stays open
let answered = !val('--answer');
const gotAnswer = () => { if (!answered) { answered = true; markAnswered(root, slug, u.unit); } };
let err = '';
child.stderr.on('data', (d) => { err = (err + d).slice(-2000); });
child.on('error', (e) => { err = e.message; });
let used = 0, cost = 0, result = '', paused = false, buf = '';
const perMsg = new Map(); // message id -> tokens (last usage seen wins)
const noCap = exists(path.join(tasks, 'nocap')) || (cfg.noTokenCap || []).includes(path.basename(root));
const limit = u.tokens && !noCap ? u.tokens * 1.5 : Infinity;
child.stdout.on('data', (d) => {
  buf += d; let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, i); buf = buf.slice(i + 1);
    let ev; try { ev = JSON.parse(line); } catch { continue; }
    const us = ev.message?.usage;
    // stream-json sends one assistant event per content block, each repeating the message's usage: count each message id once (latest usage).
    if (ev.type === 'assistant' && us) { perMsg.set(ev.message.id || perMsg.size, (us.input_tokens || 0) + (us.output_tokens || 0) + (us.cache_creation_input_tokens || 0) + Math.round((us.cache_read_input_tokens || 0) * 0.1)); used = [...perMsg.values()].reduce((a, b) => a + b, 0); }
    if (ev.type === 'result') { result = String(ev.result || '').trim().split('\n').pop(); cost = ev.total_cost_usd || 0; }
    if (used) gotAnswer();
    if (used > limit && !paused) { paused = true; child.kill('SIGTERM'); }
  }
});
child.on('close', (code) => {
  fs.rmSync(path.join(running, u.unit), { force: true });
  const noStart = code !== 0 && !paused && !used;
  if (!noStart) gotAnswer();
  const wq = path.join(wt, '.claude', 'tasks', slug, 'questions.md');
  if (exists(wq)) { fs.mkdirSync(tasks, { recursive: true }); fs.appendFileSync(path.join(tasks, 'questions.md'), readText(wq)); fs.rmSync(wq); }
  const cause = (result || err.trim().split('\n').pop() || `claude ended with code ${code}`).replace(/[|\s]+/g, ' ').slice(0, 200);
  const strays = strayFiles(wt, unitBase());
  const status = strays.length ? 'owns-violation' : paused ? 'paused-over-budget' : code === 0 ? 'finished' : noStart ? `no-start: ${cause}` : `exit-${code}`;
  logRun(root, slug, u.unit, { setting: `${model}/${u.effort}`, tokens: used, estimate: u.tokens, cost, status });
  const next = code !== 0 && !paused && !noStart ? escalate(base, failures + 1, { routing, cfg }) : null;
  if (next) logRoute({ cwd: root, program: slug, label: u.unit, model: next.model, effort: next.effort, reason: `next run after failure ${failures + 1}: ${next.action}: ${next.reason}` });
  if (strays.length) { process.exitCode = 1; console.log(`${u.unit} | blocked | changed outside owns: ${strays.join(', ')}; review or revert before merge | ${used} | owns`); }
  else if (paused) console.log(`${u.unit} | blocked | paused at ${used} tokens (150% of ${u.tokens}); ask: continue, simplify or stop | ${used} | budget`);
  else if (noStart) console.log(`${u.unit} | blocked | could not start: ${cause}; the model did not run, so nothing is raised | 0 | start`);
  else console.log(result.includes('|') ? result : `${u.unit} | ${code === 0 ? 'done' : 'blocked'} | ${result || 'no summary'}${next ? ` (next run: ${next.action} ${next.model.replace('claude-', '')}/${next.effort})` : ''} | ${used} | see questions.md`);
  try { console.log(showNext(nextAction(slug, { repo: root, cfg }))); } catch (e) { console.log(`next: not known (${e.message})`); }
});
