#!/usr/bin/env node
// SessionStart: start the skill sync (at most once a day), then the safety lines (never cut), at most 5 lines about the current project and
// its STATUS.md. A worker session (.claude/owns.txt) gets no STATUS.md: its brief holds what it needs.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { KIT, STATE, readJSON, writeJSON, readStdin, readText, git, exists, localConfig, localConfigBroken, kitVersion, findUp } from '../lib/common.mjs';
import { line as agentsLine } from '../lib/agents.mjs';
import { protectedSites } from '../lib/site.mjs';
import { osSetup, writeEnv } from '../lib/os.mjs';

let input = {};
try { input = JSON.parse(readStdin() || '{}'); } catch {}
const cwd = input.cwd || process.cwd();
const out = [];     // project lines, cut to 5
const safety = [];  // always printed, first
const notes = [];   // kit messages, printed last when there is room

const st = readJSON(STATE, {});
if (st.skillsMessage && !st.skillsShown) { notes.push(st.skillsMessage); st.skillsShown = true; writeJSON(STATE, st); }
// FOREMAN_NO_BACKGROUND: the tests set it, so no detached child outlives them and refills their temp folder.
const background = !process.env.FOREMAN_NO_BACKGROUND;
// skill sync, once a day; reads the master list from main
if (background && (!st.lastSkillSync || Date.now() - Date.parse(st.lastSkillSync) > 24 * 3600e3)) {
  st.lastSkillSync = new Date().toISOString(); writeJSON(STATE, st);
  const sk = spawn(process.execPath, [path.join(KIT, 'scripts', 'skills.mjs'), 'sync', '--background'], { detached: true, stdio: 'ignore' });
  sk.unref();
}

const top = git(cwd, 'rev-parse', '--show-toplevel').out || cwd;
const branch = git(cwd, 'rev-parse', '--abbrev-ref', 'HEAD').out || '-';
const has = (f) => exists(path.join(top, f));
const stack = has('apps') && has('sites') ? 'frappe bench'
  : has('hooks.py') || globHooks(top) ? 'frappe app'
  : /@medusajs\//.test(readPkg(top)) ? 'medusa'
  : /"next"/.test(readPkg(top)) ? 'nextjs'
  : has('Cargo.toml') ? 'rust' : has('go.mod') ? 'go' : has('pubspec.yaml') ? 'flutter'
  : has('pyproject.toml') ? 'python' : has('package.json') ? 'js' : 'other';
const skill = /^frappe/.test(stack) ? 'frappe-dev' : stack === 'medusa' ? 'medusa-dev' : /^(nextjs|js)$/.test(stack) ? 'nextjs-js' : stack === 'rust' ? 'rust-dev' : 'other-stack';
const inRepo = !!git(cwd, 'rev-parse', '--show-toplevel').out;
const childRepos = inRepo ? [] : subRepos(top);
if (!inRepo && stack === 'other' && childRepos.length) out.push(`project: none (${path.basename(top)} holds ${childRepos.length} repos, for example ${childRepos.slice(0, 3).join(', ')}). Name the repo you work in; skip project steps until then.`);
else out.push(`project: ${path.basename(top)} | stack: ${stack} | branch: ${branch} | skill: foreman:${skill}${stack === 'frappe bench' ? ' | each app under apps/ is its own repo' : ''}`);
// hooks run from the plugin cache, scripts from the clone: say so when they differ
const cfg0 = localConfig();
if (localConfigBroken()) safety.push('kit: ~/.claude/foreman.local.json is not valid JSON, so the protected sites and other settings are unknown. Tell the user.');
const cloneV = cfg0.kitPath ? readText(path.join(cfg0.kitPath, 'kit', 'VERSION')).trim() : '';
if (cloneV && cloneV !== kitVersion()) safety.push(`kit: hooks are v${kitVersion()} but scripts are v${cloneV}. Run node ${path.join(cfg0.kitPath, 'kit', 'install.mjs')} --update, then restart.`);
if (/^frappe/.test(stack)) {
  const prot = protectedSites(cfg0);
  if (prot.length) safety.push(`protected sites (real data, never touch): ${prot.join(', ')}`);
  const apps = findUp(top, 'sites/apps.txt'), bench = apps && path.dirname(path.dirname(apps));
  const at = Number(bench ? git(path.join(bench, 'apps', 'frappe'), 'log', '-1', '--format=%ct').out : 0);
  const days = at ? Math.floor((Date.now() / 1000 - at) / 86400) : 0;
  if (days > 35) safety.push(`bench: the installed Frappe release is ${days} days old; the monthly update is due. Offer it (rule F29, pattern bench-update).`);
}

// a settings file that does not parse is ignored by Claude Code, deny rules included
for (const f of ['settings.json', 'settings.local.json']) {
  const s = readText(path.join(top, '.claude', f)).trim();
  if (!s) continue;
  try { JSON.parse(s); } catch { safety.push(`kit: .claude/${f} is not valid JSON, so its rules (deny too) may not be active. Tell the user.`); }
}

const tasks = path.join(top, '.claude', 'tasks');
if (exists(tasks)) {
  const progs = fs.readdirSync(tasks).filter((d) => exists(path.join(tasks, d, 'status.md')))
    .map((d) => ({ d, t: fs.statSync(path.join(tasks, d, 'status.md')).mtimeMs })).sort((a, b) => b.t - a.t);
  if (progs[0]) {
    const s = fs.readFileSync(path.join(tasks, progs[0].d, 'status.md'), 'utf8');
    const gate = (s.match(/^gate:\s*(.+)$/im) || [])[1] || '?';
    out.push(`program: ${progs[0].d} | gate: ${gate} | resume: ORCHESTRATE resume ${progs[0].d}`);
  }
}
// STATUS.md is the one state file (Now / Next / Decided); a repo that has not moved yet names its old files
const MAX_STATUS = 40, worker = has('.claude/owns.txt');
let status = [];
if (!worker && has('STATUS.md')) {
  const all = readText(path.join(top, 'STATUS.md')).trimEnd().split(/\r?\n/);
  status = ['STATUS.md:', ...all.slice(0, MAX_STATUS)];
  if (all.length > MAX_STATUS) status.push(`(STATUS.md has ${all.length} lines; ${MAX_STATUS} shown. Cut it to about 30.)`);
} else if (!worker) {
  const read = ['HANDOFF.md', 'pending_work'].filter(has);
  if (read.length) out.push(`read first: ${read.join(', ')} (no STATUS.md yet)`);
}
if (!worker && inRepo) out.push(`before you change code: load ${'foreman:' + skill}; add foreman:enterprise-core for money, permissions or data. Read only the docs the task needs.${status.length ? ' Never re-ask a point under Decided; finish open items that belong to the task.' : ''}`);
// the AI helper choices made in Foreman (one line, only when one differs from the default)
const ag = agentsLine(cfg0); if (ag) safety.push(ag);
if (worker) safety.push('worker session: edit only files in .claude/owns.txt; questions go to questions.md');
// what differs per operating system: kit/os/
const shell = osSetup(); if (shell.line) safety.push(shell.line); writeEnv(shell.env);
const body = out.slice(0, 5);
process.stdout.write([...safety, ...body, ...notes.slice(0, Math.max(0, 5 - body.length)), ...status].join('\n') + '\n');

function readPkg(d) { try { return fs.readFileSync(path.join(d, 'package.json'), 'utf8'); } catch { return ''; } }
function subRepos(d) { try { return fs.readdirSync(d).filter((x) => !x.startsWith('.') && exists(path.join(d, x, '.git'))); } catch { return []; } }
function globHooks(d) { try { return fs.readdirSync(d).some((x) => exists(path.join(d, x, 'hooks.py'))); } catch { return false; } }
