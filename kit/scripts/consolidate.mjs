#!/usr/bin/env node
// The mechanical part of the consolidate skill, so the skill stays short.
//   node kit/scripts/consolidate.mjs [stock] [--dir <repo>] [--json]   read only: one table of everything to bring together
//   node kit/scripts/consolidate.mjs finish [--dir <repo>]             gate, gate line in the last commit, push, tidy
// stock: the target branch and its upstream; this checkout, its worktrees and every other clone of the same repo on this
// computer (same first commit), each with branch, ahead and behind, unsaved files, unpushed commits, stashes and recent
// sessions (by real path, so a symlinked folder counts); unmerged branches; remotes (upstream, mirrors, dead ones);
// version clashes (two branches or clones that set the same version, or one at or below the target's).
// finish: only the user's request to consolidate is the yes for it. It runs gate.mjs --reuse, writes "Gate: PASS ..." into
// the last commit when it is not pushed yet, pushes the target branch to its upstream only (mirrors follow their own sync
// job), deletes the upstream's work branches (unit/, feat/, fix/ ...) that are merged into the target, and runs tidy.mjs
// --merged. It stops when the checkout is not on the target or has uncommitted changes. Never --force.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { KIT, HOME, localConfig, semverCmp } from '../lib/common.mjs';
import { g, repoInfo, readStamp, stampGate } from '../lib/git.mjs';
import { projectDirs } from '../lib/folders.mjs';
import { project, sessions } from '../lib/work.mjs';

const args = process.argv.slice(2), di = args.indexOf('--dir'), json = args.includes('--json');
const cmd = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--dir') || 'stock';
const info = repoInfo(path.resolve(di >= 0 ? args[di + 1] || '.' : '.'));
if (!info) { console.error('consolidate: not inside a git repo'); process.exit(2); }
const top = info.mainTop, lines = (s) => s.split('\n').filter(Boolean);
const real = (p) => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };
const roots = (d) => new Set(lines(g(d, 'rev-list', '--max-parents=0', 'HEAD').out));
const target = g(top, 'symbolic-ref', '--short', 'refs/remotes/origin/HEAD').out.replace(/^origin\//, '') || (g(top, 'rev-parse', '--verify', '--quiet', 'main').code ? 'master' : 'main');
const upstream = g(top, 'config', `branch.${target}.remote`).out || 'origin';

// remotes: the upstream is pushed; the others are mirrors, reported, and checked only for being there
function remotes() {
  return lines(g(top, 'remote').out).map((name) => {
    const url = g(top, 'remote', 'get-url', name).out, local = !/^[\w+.-]+:\/\/|^[^/\\]+@[^:]+:/.test(url);
    const alive = local ? fs.existsSync(url) : spawnSync('git', ['ls-remote', '--heads', url], { timeout: 15000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } }).status === 0;
    return { name, url, role: name === upstream ? 'upstream' : 'mirror', alive };
  });
}
// every other clone of this repo on this computer: the coding folders, the kit folder and the home folder's first level
function clones() {
  const cfg = localConfig(), mine = roots(top), seen = new Set([real(top)]), out = [];
  let home = []; try { home = fs.readdirSync(HOME).map((n) => path.join(HOME, n)); } catch { /* none */ }
  for (const d of [...projectDirs(cfg), cfg.kitPath, ...home].filter(Boolean)) {
    if (!fs.existsSync(path.join(d, '.git'))) continue;
    const r = real(d); if (seen.has(r)) continue; seen.add(r);
    if ([...roots(r)].some((c) => mine.has(c))) out.push(r);
  }
  return out;
}
// version files a ref changed since it left the target, with the version it sets
const VFILES = ['VERSION', 'kit/VERSION', 'package.json', 'Cargo.toml', 'pyproject.toml', '.claude-plugin/plugin.json', 'kit/.claude-plugin/plugin.json'];
function versionOf(dir, ref, file) {
  const t = g(dir, 'show', `${ref}:${file}`).out;
  if (file.endsWith('.json')) { try { return JSON.parse(t).version || null; } catch { return null; } }
  if (file.endsWith('.toml')) return (t.match(/^version\s*=\s*"([^"]+)"/m) || [])[1] || null;
  return t.trim() || null;
}
function versions(dir, ref, base) {
  const changed = new Set(lines(g(dir, 'diff', '--name-only', `${base}...${ref}`).out));
  return VFILES.filter((f) => changed.has(f)).map((f) => ({ file: f, version: versionOf(dir, ref, f) })).filter((v) => v.version);
}

async function stock() {
  g(top, 'fetch', '--quiet', '--prune', upstream);
  const base = g(top, 'rev-parse', '--verify', '--quiet', `${upstream}/${target}`).code ? target : `${upstream}/${target}`;
  const sess = sessions({ days: 14 }).map((s) => ({ ...s, real: real(s.cwd) }));
  const others = clones(), baseSha = g(top, 'rev-parse', base).out, extra = [];
  const places = [];
  for (const [kind, dir] of [['checkout', top], ...others.map((d) => ['clone', d])]) {
    const p = await project(dir, { sess: [] });
    // a clone can name its remotes in any way, or lack the target's newest commit: then count from what both have
    const from = kind !== 'clone' ? base : !g(dir, 'cat-file', '-e', `${baseSha}^{commit}`).code ? baseSha : lines(g(dir, 'for-each-ref', '--format=%(objectname)', 'refs/remotes', `refs/heads/${target}`).out).find((c) => !g(top, 'merge-base', '--is-ancestor', c, baseSha).code);
    const counts = (ref) => (from && lines(g(dir, 'rev-list', '--left-right', '--count', `${ref}...${from}`).out)[0]?.split(/\s+/).map(Number)) || [0, 0];
    // a clone's other branches: each tip that no local branch of this checkout holds
    if (kind === 'clone') for (const l of lines(g(dir, 'for-each-ref', '--format=%(refname:short) %(objectname)', 'refs/heads').out)) {
      const [b, tip] = [l.slice(0, l.lastIndexOf(' ')), l.slice(l.lastIndexOf(' ') + 1)];
      if (b === p.branch || !g(top, 'merge-base', '--is-ancestor', tip, baseSha).code) continue;
      if (!g(top, 'for-each-ref', '--count=1', '--contains', tip, 'refs/heads').out) extra.push({ path: dir, branch: b, bringIn: `git fetch ${dir} ${b} && git merge FETCH_HEAD` });
    }
    const trees = [{ path: dir, branch: p.branch }, ...p.worktrees.filter((w) => real(w.path) !== real(dir))];
    for (const w of trees) {
      const wd = real(w.path), [ahead, behind] = w.branch && w.branch !== '(no branch)' ? counts(w.branch) : [0, 0];
      // a clone's commits that this checkout lacks; none when its tip is already here
      const tip = g(wd, 'rev-parse', 'HEAD').out, has = !g(top, 'merge-base', '--is-ancestor', tip, 'HEAD').code;
      const own = sess.filter((s) => s.real === wd || s.real.startsWith(wd + path.sep));
      places.push({ kind: w.path === dir ? kind : 'worktree', path: wd, branch: w.branch || '(detached)', ahead, behind,
        unsaved: lines(g(wd, 'status', '--porcelain').out).length, stashes: w.path === dir ? p.stashes : 0,
        sessions: [...new Set(own.map((s) => s.cwd))], titles: own.map((s) => s.title || s.prompt).filter(Boolean).slice(0, 3),
        tip, has, bringIn: kind === 'clone' && w.path === dir && !has && g(top, 'merge-base', '--is-ancestor', tip, baseSha).code && w.branch && w.branch !== '(no branch)' ? `git fetch ${dir} ${w.branch} && git merge FETCH_HEAD` : '' });
    }
  }
  const unmerged = lines(g(top, 'branch', '--format=%(refname:short)', '--no-merged', base).out).filter((b) => b !== target);
  // version clashes: the target's version, then each branch and each clone's branch that changed a version file
  const tv = Object.fromEntries(VFILES.map((f) => [f, versionOf(top, base, f)]).filter(([, v]) => v));
  const sets = [{ from: 'this checkout', dir: top, ref: 'HEAD' }, ...unmerged.map((b) => ({ from: b, dir: top, ref: b })), ...places.filter((p) => p.kind === 'clone' && p.ahead && !p.has).map((p) => ({ from: `${p.path} ${p.branch}`, dir: p.path, ref: p.branch }))]
    .flatMap((s) => { const mb = g(s.dir, 'merge-base', s.ref, base).out; return mb ? versions(s.dir, s.ref, mb).map((v) => ({ ...v, from: s.from })) : []; });
  const clashes = [];
  for (const v of sets) {
    if (tv[v.file] && semverCmp(v.version, tv[v.file]) <= 0) clashes.push(`${v.from}: ${v.file} ${v.version}, the target already has ${tv[v.file]}`);
    const twin = sets.find((o) => o !== v && o.file === v.file && o.version === v.version && o.from < v.from);
    if (twin) clashes.push(`${twin.from} and ${v.from}: both set ${v.file} ${v.version}`);
  }
  const s = readStamp(top), head = g(top, 'rev-parse', 'HEAD').out;
  return { target, upstream, base, places, extra, unmerged, stashes: lines(g(top, 'stash', 'list').out).length, remotes: remotes(), clashes,
    gate: s?.head === head ? `PASS on this commit at ${s.at}` : s ? `last PASS on ${s.head.slice(0, 7)}` : 'no pass recorded' };
}

function show(r) {
  const out = [`target ${r.target} (upstream ${r.upstream}); gate: ${r.gate}`];
  out.push('kind | path | branch | ahead/behind | unsaved | stashes | sessions');
  for (const p of r.places) out.push(`${p.kind} | ${p.path} | ${p.branch} | ${p.ahead}/${p.behind} | ${p.unsaved} | ${p.stashes} | ${p.sessions.join(', ') || '-'}${p.titles.length ? ` (${p.titles.join('; ')})` : ''}`);
  for (const p of r.places.filter((x) => x.bringIn)) out.push(`bring in: ${p.bringIn}`);
  for (const e of r.extra) out.push(`bring in: ${e.bringIn}`);
  if (r.unmerged.length) out.push(`unmerged branches: ${r.unmerged.join(', ')}`);
  out.push(`remotes: ${r.remotes.map((m) => `${m.name} ${m.role}${m.alive ? '' : ' DEAD (not pushed)'}`).join(', ') || 'none'}`);
  out.push(r.clashes.length ? `version clashes:\n- ${r.clashes.join('\n- ')}` : 'version clashes: none');
  console.log(out.join('\n'));
}

// branches that sessions and workers make; release, production and other merged branches stay
const WORK = /^(unit|feat|feature|fix|claude|air|codex)\//;
function finish() {
  // the gate, the gate line and the push must all be about the same commit
  const on = g(top, 'symbolic-ref', '--short', '--quiet', 'HEAD').out;
  if (on !== target) { console.log(`consolidate: ${top} is not on ${target} (it is on ${on || 'no branch'}); nothing pushed`); process.exit(1); }
  if (g(top, 'status', '--porcelain', '--untracked-files=no').out) { console.log('consolidate: uncommitted changes; commit them first. Nothing pushed'); process.exit(1); }
  const node = process.execPath, gate = spawnSync(node, [path.join(KIT, 'scripts', 'gate.mjs'), '--reuse'], { cwd: top, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  if (gate.status !== 0) { console.log(`${gate.stdout}consolidate: gate failed; nothing pushed`); process.exit(1); }
  const s = readStamp(top);
  if (s?.head !== g(top, 'rev-parse', 'HEAD').out) { console.log(`${gate.stdout}consolidate: the gate recorded no pass for this commit; nothing pushed`); process.exit(1); }
  const last = (gate.stdout.match(/^gate: PASS.*$/m) || [`gate: PASS at ${s?.at}`])[0];
  const pushed = !g(top, 'merge-base', '--is-ancestor', 'HEAD', `${upstream}/${target}`).code;
  const msg = g(top, 'log', '-1', '--format=%B').out;
  if (!pushed && !/^Gate: /m.test(msg) && s) {
    // the message changes, the tree does not: the pass still holds for the new commit
    const a = g(top, 'commit', '--amend', '--quiet', '--no-verify', '-m', `${msg}\n\nGate: ${last.replace(/^gate: /, '')}`.replace(/\n{3,}/g, '\n\n'));
    if (a.code) { console.log(`consolidate: could not add the gate line: ${a.err}`); process.exit(1); }
    stampGate(top, s.cmd, s.derived);
  }
  const live = remotes().find((m) => m.role === 'upstream');
  if (!live?.alive) { console.log(`consolidate: upstream ${upstream} cannot be reached; nothing pushed`); process.exit(1); }
  const p = g(top, 'push', upstream, `${target}:${target}`);
  if (p.code) { console.log(`consolidate: push to ${upstream} failed: ${p.err.split('\n').pop()}`); process.exit(1); }
  g(top, 'fetch', '--quiet', '--prune', upstream);
  const gone = lines(g(top, 'branch', '-r', '--format=%(refname:short)', '--merged', `${upstream}/${target}`).out)
    .filter((b) => b.startsWith(`${upstream}/`) && ![`${upstream}/${target}`, `${upstream}/HEAD`, upstream].includes(b)).map((b) => b.slice(upstream.length + 1));
  const del = gone.filter((b) => WORK.test(b) && !g(top, 'push', upstream, '--delete', b).code), kept = gone.filter((b) => !del.includes(b));
  const tidy = spawnSync(node, [path.join(KIT, 'scripts', 'tidy.mjs'), '--merged', '--into', target], { cwd: top, encoding: 'utf8' });
  const mirrors = remotes().filter((m) => m.role === 'mirror').map((m) => `${m.name}${m.alive ? '' : ' (dead)'}`);
  console.log([`pushed ${target} to ${upstream} (${g(top, 'rev-parse', '--short', 'HEAD').out}); ${last}`,
    `remote branches deleted: ${del.join(', ') || 'none'}${kept.length ? `; merged but kept: ${kept.join(', ')}` : ''}`, (tidy.stdout || tidy.stderr || '').trim() || 'tidy: nothing',
    `not pushed (mirrors follow their sync job): ${mirrors.join(', ') || 'none'}`].join('\n'));
}

if (cmd === 'finish') finish();
else if (cmd === 'stock') { const r = await stock(); if (json) console.log(JSON.stringify(r, null, 1)); else show(r); }
else { console.error(`consolidate: unknown command ${cmd}; use stock or finish`); process.exit(2); }
