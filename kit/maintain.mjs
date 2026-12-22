#!/usr/bin/env node
// COLLECT (maintainer only, manual, zero tokens). Reads inbox/*.json from main and from the inbox branch as data
// (that branch is never merged: anyone who can push it could change kit code), validates each
// entry, shows a summary of 10 lines or fewer and accepts nothing without your yes. On yes:
// writes lessons into kit/lessons/<stack>.md, catalogue entries into catalog/,
// regenerates RULES.md and the skill rule blocks, bumps the version, tags a release, pushes
// main and the tag, and removes the processed inbox files. Nothing in the checkout changes before the yes.
//   node kit/maintain.mjs [--dry-run]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline/promises';
import { KIT, REPO, readJSON, writeJSON, readText, git, run, semverCmp } from './lib/common.mjs';
import { validate, similar, norm } from './lib/inbox.mjs';
import { loadRules, saveLessons } from './lib/rulesrc.mjs';

const dry = process.argv.includes('--dry-run');
const die = (m) => { console.error(m); process.exit(1); };
if (git(REPO, 'rev-parse', '--abbrev-ref', 'HEAD').out !== 'main') die('switch the kit repo to main first');
if (git(REPO, 'status', '--porcelain', '--untracked-files=no').out) die('the kit repo has uncommitted changes; commit or stash them first');
git(REPO, 'fetch', '--quiet', '--prune', 'origin', '+refs/heads/main:refs/remotes/origin/main');
// no pull here: the checkout stays as it is until the yes
if (git(REPO, 'merge-base', '--is-ancestor', 'origin/main', 'HEAD').code !== 0) die('local main is behind origin/main; run: git pull --ff-only');

// entries wait on the `inbox` branch (contribute.mjs flush); only its inbox/*.json files are read, never merged
const fetchInbox = () => git(REPO, 'fetch', '--quiet', 'origin', '+refs/heads/inbox:refs/remotes/origin/inbox').code === 0;
const hasInbox = fetchInbox();
// regular files only (no symlinks): { path -> { blob, size } }
function entries(ref) {
  const out = new Map();
  for (const line of git(REPO, 'ls-tree', '-l', ref, 'inbox/').out.split('\n')) {
    const m = line.match(/^100(?:644|755) blob ([0-9a-f]+) +(\d+)\t(inbox\/[\w.-]+\.json)$/);
    if (m) out.set(m[3], { blob: m[1], size: Number(m[2]) });
  }
  return out;
}
const local = entries('HEAD'), found = new Map(local);
if (hasInbox) {
  // only what the inbox branch added or changed since it left main: a processed entry does not come back
  const diff = git(REPO, 'diff', '--name-only', '--no-renames', '--diff-filter=AM', 'HEAD...origin/inbox', '--', 'inbox');
  if (diff.code !== 0) die('could not compare the inbox branch with main');
  const remote = entries('origin/inbox');
  for (const f of diff.out.split('\n')) if (remote.has(f)) found.set(f, remote.get(f));
}
const inboxFiles = [...found.keys()].sort();
const rules = loadRules();
rules.lessons ||= [];
const allRules = [...rules.groups.flatMap((g) => g.rules.map((r) => r.text)), ...rules.lessons.map((l) => l.text)];
const accepted = { lesson: [], catalog: [] }, rejected = [];
const seen = new Set();
for (const f of inboxFiles) {
  const { blob, size } = found.get(f);
  if (size > 4000) { rejected.push([f, 'file too large']); continue; }
  const raw = git(REPO, 'cat-file', 'blob', blob).out;
  const v = validate(raw);
  if (!v.ok) { rejected.push([f, v.errs.join('; ')]); continue; }
  const e = v.entry;
  const key = e.type === 'lesson' ? norm(e.lesson + ' ' + e.fix) : 'cat:' + e.entry.name;
  if (seen.has(key)) { rejected.push([f, 'duplicate in inbox']); continue; }
  seen.add(key);
  if (e.type === 'lesson' && allRules.some((t) => similar(t, `${e.fix} ${e.lesson}`) > 0.7)) { rejected.push([f, 'near-duplicate of an existing rule']); continue; }
  accepted[e.type].push({ ...e, file: f });
}

// summary: 10 lines or fewer
const out = [`inbox: ${inboxFiles.length} file(s); valid: ${accepted.lesson.length} lesson(s), ${accepted.catalog.length} catalogue entr(ies); rejected: ${rejected.length}`];
for (const l of accepted.lesson.slice(0, 5)) out.push(`+ [${l.stack}/${l.cause}] ${l.fix} (${l.lesson}) - ${l.project}`);
if (accepted.lesson.length > 5) out.push(`+ ... ${accepted.lesson.length - 5} more lesson(s)`);
if (accepted.catalog.length) out.push(`+ catalogue: ${accepted.catalog.map((c) => c.entry.name).slice(0, 6).join(', ')}${accepted.catalog.length > 6 ? ', ...' : ''}`);
for (const [f, why] of rejected.slice(0, 10 - out.length - 1)) out.push(`- rejected ${path.basename(f)}: ${why}`);
console.log(out.slice(0, 10).join('\n'));
if (!accepted.lesson.length && !accepted.catalog.length) {
  if (!rejected.length) process.exit(0);
}
if (dry) process.exit(0);

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ans = (await rl.question('Accept the valid entries, release and remove the processed inbox files? [y/N] ')).trim().toLowerCase();
rl.close();
if (ans !== 'y' && ans !== 'yes') { console.log('Nothing changed.'); process.exit(0); }

// write lessons into the lessons list (id <stack letter>G<nn>, next free number); catalogue entries as files
const PFX = { frappe: 'F', medusa: 'M', nextjs: 'N', rust: 'R', other: 'O', enterprise: 'E' };
for (const l of accepted.lesson) {
  const stack = PFX[l.stack] ? l.stack : 'other';
  const re = new RegExp(`^${PFX[stack]}G(\\d+)$`);
  const n = Math.max(0, ...rules.lessons.map((x) => Number((x.id.match(re) || [])[1] || 0))) + 1;
  const fix = l.fix.replace(/[.\s]+$/, '');
  const why = l.lesson.replace(/[.\s]+$/, '');
  rules.lessons.push({ id: `${PFX[stack]}G${String(n).padStart(2, '0')}`, stack, text: `${fix}. ${why.charAt(0).toUpperCase()}${why.slice(1)}.`, source: l.project, added: l.created.slice(0, 10) });
}
saveLessons(rules.lessons);
for (const c of accepted.catalog) {
  const file = path.join(REPO, 'catalog', c.entry.name.replace(/^@/, '').replace(/\//g, '__') + '.json');
  writeJSON(file, { ...readJSON(file, {}), ...c.entry, updated: c.created.slice(0, 10) });
}
const gen = run(process.execPath, [path.join(KIT, 'scripts', 'rules.mjs')]);
if (gen.code !== 0) die(`rules.mjs failed: ${gen.err}`);

// version bump: minor for lessons, patch for catalogue only
const cur = readText(path.join(KIT, 'VERSION')).trim();
const [ma, mi, pa] = cur.split('.').map(Number);
const next = accepted.lesson.length ? `${ma}.${mi + 1}.0` : `${ma}.${mi}.${pa + 1}`;
fs.writeFileSync(path.join(KIT, 'VERSION'), next + '\n');
const pj = path.join(KIT, '.claude-plugin', 'plugin.json');
writeJSON(pj, { ...readJSON(pj), version: next });
if (local.size) git(REPO, 'rm', '--quiet', '--ignore-unmatch', '--', ...local.keys());
if (git(REPO, 'add', 'kit', 'catalog', 'RULES.md', 'SKILLS.md').code !== 0) die('git add failed');
const msg = `kit v${next}: ${accepted.lesson.length} lesson(s), ${accepted.catalog.length} catalogue entr(ies)`;
if (git(REPO, 'commit', '--quiet', '-m', msg).code !== 0) die('commit failed');
const signed = !!git(REPO, 'config', 'user.signingkey').out;
git(REPO, 'tag', signed ? '-s' : '-a', `v${next}`, '-m', msg);
const push = git(REPO, 'push', '--quiet', '--atomic', 'origin', 'main', `v${next}`);
if (push.code !== 0) die(`push failed: ${push.err.split('\n')[0]}. The commit and tag v${next} exist locally; fix the cause, then: git pull --rebase && git push --atomic origin main v${next}`);
// the inbox branch restarts from the release: a new commit on top of it with main's files, so the push is a
// fast-forward and main never takes its history. Entries that arrived meanwhile stay on it.
function resetInbox() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'foreman-collect-'));
  const idx = (...a) => run('git', ['-C', REPO, ...a], { env: { ...process.env, GIT_INDEX_FILE: path.join(dir, 'index') } });
  const processed = new Set([...found].map(([f, v]) => `${f} ${v.blob}`));
  try {
    for (let attempt = 0; attempt < 4; attempt++) {
      if (!fetchInbox()) return false;
      if (idx('read-tree', 'HEAD').code !== 0) return false;
      for (const [f, v] of entries('origin/inbox')) if (!processed.has(`${f} ${v.blob}`)) idx('update-index', '--add', '--cacheinfo', `100644,${v.blob},${f}`);
      const tree = idx('write-tree').out;
      const commit = git(REPO, 'commit-tree', tree, '-p', 'origin/inbox', '-p', 'HEAD', '-m', `inbox: restart from v${next}`).out;
      if (commit && git(REPO, 'push', '--quiet', 'origin', `${commit}:refs/heads/inbox`).code === 0) return true;
    }
    return false;
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
if (hasInbox && !resetInbox()) console.error('the inbox branch could not be restarted; its processed entries stay there');
console.log(`released v${next}; ${inboxFiles.length} inbox file(s) processed. ${signed ? 'Tag signed.' : 'Tag not signed (set user.signingkey to sign).'}`);
