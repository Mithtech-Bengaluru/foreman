#!/usr/bin/env node
// Read-only scan for /mithtech:tidy. Prints findings per area and changes nothing. Zero tokens until it prints.
//   node kit/scripts/tidy.mjs [work|rules|deps|disk|lessons] [--dir <repo>]
import fs from 'node:fs';
import path from 'node:path';
import { KIT, REPO, run, git, exists, readText, readJSON, localConfig } from '../lib/common.mjs';
import { loadRules, RULES_DIR } from '../lib/rulesrc.mjs';
import { similar } from '../lib/inbox.mjs';

const AREAS = ['work', 'rules', 'deps', 'disk', 'lessons'];
const args = process.argv.slice(2), di = args.indexOf('--dir');
const pick = args.filter((a, i) => !a.startsWith('--') && (di < 0 || i !== di + 1));
const bad = pick.find((a) => !AREAS.includes(a));
if (bad) { console.error(`unknown area ${bad}; areas: ${AREAS.join(' ')}`); process.exit(2); }
const start = path.resolve(di >= 0 ? args[di + 1] || '.' : '.');
const top = git(start, 'rev-parse', '--show-toplevel').out;
if (!top) { console.error(`tidy: ${start} is not inside a git repo`); process.exit(2); }
const lines = (s) => s.split('\n').filter(Boolean);
const tracked = lines(git(top, 'ls-files').out);

const scan = {
  work() {
    const out = [];
    const main = git(top, 'symbolic-ref', '--short', 'refs/remotes/origin/HEAD').out.replace(/^origin\//, '') || 'main';
    const cur = git(top, 'rev-parse', '--abbrev-ref', 'HEAD').out;
    for (const b of lines(git(top, 'branch', '--format=%(refname:short)', '--merged', main).out)) if (b !== main && b !== cur && !b.startsWith('(')) out.push(`merged branch: ${b}`);
    for (const b of lines(git(top, 'branch', '--format=%(refname:short)', '--no-merged', main).out)) if (b !== cur && !b.startsWith('(')) out.push(`unmerged branch: ${b}`);
    for (const w of lines(git(top, 'worktree', 'list', '--porcelain').out).filter((l) => l.startsWith('worktree ')).slice(1)) out.push(`worktree: ${w.slice(9)}`);
    for (const s of lines(git(top, 'stash', 'list').out)) out.push(`stash: ${s}`);
    return out;
  },
  rules() {
    const out = [];
    for (const f of ['HANDOFF.md', 'pending_work']) if (exists(path.join(top, f))) out.push(`old state file: ${f} (merge into STATUS.md)`);
    const st = readText(path.join(top, 'STATUS.md')).trimEnd().split('\n').length;
    if (st > 40) out.push(`STATUS.md has ${st} lines (about 30)`);
    const rules = loadRules().groups.flatMap((g) => g.rules), ids = new Set(rules.map((r) => r.id));
    const gone = new Set([...readText(path.join(RULES_DIR, 'RETIRED.md')).matchAll(/^- ([A-Z]+\d+):/gm)].map((m) => m[1]));
    const sentences = rules.flatMap((r) => r.text.split(/(?<=[.;:])\s+/).filter((s) => s.split(/\s+/).length > 5).map((s) => [r.id, s]));
    for (const f of tracked.filter((x) => /(^|\/)(CLAUDE|AGENTS)(\.local)?\.md$|(^|\/)\.claude\/rules\/.*\.md$/.test(x))) {
      const text = readText(path.join(top, f)).split('\n');
      if (text.length > 120) out.push(`${f} has ${text.length} lines`);
      text.forEach((l, i) => {
        for (const m of l.matchAll(/\(?\brules? ([A-Z]\d\d)\b/g)) if (gone.has(m[1]) && !ids.has(m[1])) out.push(`${f}:${i + 1} names retired rule ${m[1]}`);
        const s = l.replace(/^[\s>*#-]+/, '');
        if (s.split(/\s+/).length < 6) return;
        const hit = s.split(/(?<=[.;:])\s+/).map((x) => sentences.find(([, r]) => similar(x, r) > 0.7)).find(Boolean);
        if (hit) out.push(`${f}:${i + 1} repeats ${hit[0]}: ${s.slice(0, 80)}`);
      });
    }
    return out;
  },
  deps() {
    const out = [];
    // Knip knows imports, scripts and config files; the text search below is for computers without it
    const k = tracked.includes('package.json') && !process.env.MITHTECH_NO_KNIP ? run('knip', ['--dependencies', '--no-exit-code', '--reporter', 'json'], { cwd: top, timeout: 300000, maxBuffer: 64 << 20 }) : null;
    let found = null; try { found = JSON.parse(k.out).issues; } catch { /* not installed, or it could not read the repo */ }
    if (found) { for (const x of found) for (const d of [...(x.dependencies || []), ...(x.devDependencies || [])]) out.push(`${x.file}: unused package ${d.name} (Knip)`); return out; }
    for (const f of tracked.filter((x) => /(^|\/)package\.json$/.test(x)).slice(0, 40)) {
      const dir = path.dirname(f), p = readJSON(path.join(top, f), {}), scripts = JSON.stringify(p.scripts || {});
      for (const d of Object.keys({ ...p.dependencies, ...p.devDependencies })) {
        if (d.startsWith('@types/') || scripts.includes(d.split('/').pop())) continue;
        const r = git(top, 'grep', '-lF', '-e', d, '--', dir, ':(exclude,glob)**/package.json', ':(exclude,glob)**/*lock*', ':(exclude,glob)**/*.md');
        if (!r.out) out.push(`${f}: no tracked file names ${d}`);
      }
    }
    return out;
  },
  disk() {
    const NAMES = new Set(['node_modules', 'target', 'dist', 'build', '.next', '.turbo', 'coverage', '.venv', '__pycache__']);
    const found = [];
    const size = (d) => { let n = 0; for (const e of safe(d)) { const p = path.join(d, e.name); if (e.isDirectory()) n += size(p); else if (e.isFile()) try { n += fs.lstatSync(p).size; } catch { /* gone */ } } return n; };
    const safe = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }); } catch { return []; } };
    const walk = (d, depth) => { if (depth > 4) return; for (const e of safe(d)) { if (!e.isDirectory() || e.name === '.git') continue; const p = path.join(d, e.name); if (NAMES.has(e.name) && git(top, 'check-ignore', '-q', p).code === 0) found.push([size(p), path.relative(top, p)]); else walk(p, depth + 1); } };
    walk(top, 0);
    return found.filter(([n]) => n > 50e6).sort((a, b) => b[0] - a[0]).map(([n, p]) => `${(n / 1e9).toFixed(2)} GB ${p}`);
  },
  lessons() {
    const out = [], pend = path.join(localConfig().kitPath || REPO, 'inbox', 'pending');
    const n = exists(pend) ? fs.readdirSync(pend).filter((f) => f.endsWith('.json')).length : 0;
    if (n) out.push(`${n} lesson(s) wait to be sent: node ${KIT}/scripts/contribute.mjs flush`);
    if (fs.realpathSync(top) === fs.realpathSync(REPO)) {
      const L = loadRules().lessons;
      L.forEach((a, i) => L.slice(i + 1).forEach((b) => { if (similar(a.text, b.text) > 0.6) out.push(`near-duplicate lessons: ${a.id}, ${b.id}`); }));
    }
    return out;
  },
};
for (const a of pick.length ? pick : AREAS) {
  const f = scan[a]();
  console.log(`${a}: ${f.length ? `${f.length} finding(s)` : 'clean'}`);
  for (const x of f.slice(0, 30)) console.log(`- ${x}`);
  if (f.length > 30) console.log(`- ... ${f.length - 30} more; run this area alone after the first fixes`);
}
