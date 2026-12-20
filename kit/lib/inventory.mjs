// Every place instructions live on this computer, as a list of entries. Reads names, sizes and text; never secret files.
// A new place is one more block in `inventory()`.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { KIT, HOME, CLAUDE_DIR, exists, readText, readJSON, localConfig, git } from './common.mjs';
import { secretWhy } from './guard.mjs';
import { liveRoots, projectDirs, projectName } from './folders.mjs';
import { parse } from './rulesrc.mjs';
import { accountStep } from './account.mjs';

export const hash = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 12);
export const words = (s) => s.split(/\s+/).filter(Boolean).length;
const ls = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }); } catch { return []; } };
const SKIP = new Set(['node_modules', '.git', 'target', 'dist', 'build', '.venv', 'env', '.next', '.turbo', 'vendor']);

// What an instruction is about, from its words. A guess: the page says so.
const TOPICS = [
  ['Safety and secrets', /\bsecrets?\b|password|credential|protected site|api key|\.env\b|never (read|delete|drop)|real data/i],
  ['Approvals and questions', /\bapprov|\bask (the|first|before|one)|user's yes|explicit (yes|permission)|confirm (with|first)/i],
  ['Tests and gates', /\btests?\b|\bgate\b|\bcoverage\b|regression/i],
  ['Git and release', /\bgit\b|\bpush|\bbranch|\bmerge|\bcommit|\brelease\b|worktree/i],
  ['Data and migrations', /\bmigrat|\bdatabase|\bbackup|\bpatch(es)?\b|\bschema\b/i],
  ['Screens and design', /\bUI\b|\bscreens?\b|wireframe|TonalDepth|\bcolou?rs?\b|\blayout\b|accessib/i],
  ['Sessions and parallel work', /\bsessions?\b|\bworkers?\b|\bwaves?\b|parallel|coordinator|subagent/i],
  ['Writing and reports', /\bbullets?\b|\breport\b|\bconcise|\btone\b|copywriting|active voice/i],
  ['Tools and commands', /`[^`]*(npm|pnpm|cargo|bench|node|docker|kubectl)\b[^`]*`/i],
];
export const topicsOf = (t) => TOPICS.filter(([, re]) => re.test(t)).map(([n]) => n);

// The kit's source checkout, where rules may change; an installed clone is read-only (an edit there blocks updates).
export function sourceKit(cfg = localConfig()) {
  const ok = (d) => d && exists(path.join(d, 'kit', 'rules', 'README.md')) && exists(path.join(d, '.git'));
  const inst = cfg.kitPath && path.resolve(cfg.kitPath);
  const here = path.dirname(KIT);
  for (const d of [cfg.kitSource, here !== inst && here, ...liveRoots(cfg).flatMap((r) => [path.join(r, 'foreman'), path.join(r, 'mithtech-kit')])]) if (ok(d)) return path.resolve(d);
  return null;
}

// The instruction files of this user (not the repos): one list for the inventory and the conflict check.
// scope: claude_md, memory (index: MEMORY.md), output_style, skill, agent. Only files that exist.
export function userFiles(cfg = localConfig()) {
  const t = [], add = (file, scope, o = {}) => { if (exists(file)) t.push({ file, scope, ...o }); };
  add(path.join(CLAUDE_DIR, 'CLAUDE.md'), 'claude_md');
  for (const p of cfg.projects || []) for (const f of ['CLAUDE.md', '.claude/CLAUDE.md']) add(path.join(p, f), 'claude_md');
  for (const r of liveRoots(cfg)) add(path.join(r, 'CLAUDE.md'), 'claude_md');
  for (const d of ls(path.join(CLAUDE_DIR, 'projects'))) for (const m of ls(path.join(CLAUDE_DIR, 'projects', d.name, 'memory'))) if (m.name.endsWith('.md')) add(path.join(CLAUDE_DIR, 'projects', d.name, 'memory', m.name), 'memory', { dir: d.name, index: m.name === 'MEMORY.md' });
  for (const f of ls(path.join(CLAUDE_DIR, 'output-styles'))) if (f.name.endsWith('.md')) add(path.join(CLAUDE_DIR, 'output-styles', f.name), 'output_style');
  for (const d of ls(path.join(CLAUDE_DIR, 'skills'))) add(path.join(CLAUDE_DIR, 'skills', d.name, 'SKILL.md'), 'skill', { name: d.name });
  for (const f of ls(path.join(CLAUDE_DIR, 'agents'))) if (f.name.endsWith('.md')) add(path.join(CLAUDE_DIR, 'agents', f.name), 'agent');
  return t;
}

export function inventory({ cfg = localConfig() } = {}) {
  const out = [], roots = liveRoots(cfg), root = roots[0] || null, under = (p) => roots.some((r) => p.startsWith(r + path.sep));
  const src = sourceKit(cfg), repo = src || path.dirname(KIT), kit = path.join(repo, 'kit');
  const KP = path.basename(repo); // the kit's own project: its folder name (foreman, or mithtech-kit before 3.0.3)
  const show = (p) => (root && p.startsWith(root + path.sep) ? p.slice(root.length + 1) : p.startsWith(HOME + path.sep) ? `~${p.slice(HOME.length)}` : p).split(path.sep).join('/');
  const add = (type, when, name, file, o = {}) => {
    if (file && secretWhy(file)) return;
    const text = o.text ?? (file && !o.noText ? readText(file).slice(0, 200000) : '');
    let size = 0; if (o.noText && file) try { size = fs.statSync(file).size; } catch { /* gone */ }
    let mtime = 0; try { mtime = file ? fs.statSync(file).mtimeMs : 0; } catch { /* gone */ }
    // source: the kit, this computer (your own files, settings, things from outside), or one project
    const source = o.source || (file && file.startsWith(kit + path.sep) ? 'kit' : o.project && o.project !== KP ? 'project' : o.project === KP && !file?.startsWith(kit + path.sep) && type !== 'Rule' && type !== 'Lesson' ? 'project' : 'computer');
    out.push({ id: hash(`${type}|${file}|${o.key || ''}|${name}`), type, when, name, file, place: o.place || show(file), line: o.line || null, words: o.noText ? Math.round(size / 6) : words(text), topics: topicsOf(text.slice(0, 20000)), edit: !!o.edit, project: o.project || '', cat: o.cat || '', by: o.by || '', why: o.why || '', note: o.note || '', nested: !!o.nested, stale: o.stale || [], copy: o.copy || '', key: o.key || '', skill: o.skill || '', source, mtime, text });
  };

  // kit rules and lessons, by category
  for (const f of ls(path.join(kit, 'rules')).map((e) => e.name).filter((n) => /^\d.*\.md$/.test(n)).sort()) {
    const file = path.join(kit, 'rules', f), text = readText(file); let p; try { p = parse(text, f); } catch { continue; }
    const all = p.meta.skill === 'none', at = text.split('\n');
    for (const r of p.items) add('Rule', all ? 'start' : 'needed', `${r.id} ${r.text.split(' ').slice(0, 9).join(' ').replace(/[.,:;]$/, '')}…`, file, { text: r.text, key: r.id, line: at.indexOf(`## ${r.id}`) + 1, cat: p.title, by: r.check || '', why: r.why || '', edit: !!src, skill: all ? '' : p.meta.skill, copy: all ? '~/.claude/CLAUDE.md' : `the ${p.meta.skill} skill`, project: KP, group: p.meta.group });
  }
  for (const f of ls(path.join(kit, 'lessons')).map((e) => e.name).filter((n) => n.endsWith('.md'))) {
    const file = path.join(kit, 'lessons', f), text = readText(file); let p; try { p = parse(text, f); } catch { continue; }
    const at = text.split('\n');
    for (const r of p.items) add('Lesson', 'needed', `${r.id} ${r.text.split(' ').slice(0, 9).join(' ')}…`, file, { text: r.text, key: r.id, line: at.indexOf(`## ${r.id}`) + 1, cat: p.title, edit: false, note: 'Searched by topic. Change it in the file.', project: KP });
  }
  for (const [d, type] of [['agents', 'Agent'], ['templates', 'Template'], ['patterns', 'Recipe']]) for (const e of ls(path.join(kit, d))) if (e.isFile() && e.name !== 'global-CLAUDE.md') add(type, 'needed', e.name, path.join(kit, d, e.name), { edit: !!src, project: KP });
  for (const e of ls(path.join(kit, 'skills'))) for (const f of ls(path.join(kit, 'skills', e.name))) if (f.name.endsWith('.md') && f.name !== 'reference.md') {
    const file = path.join(kit, 'skills', e.name, f.name), own = /disable-model-invocation: true/.test(readText(file));
    add(own ? 'Command' : 'Skill', 'needed', f.name === 'SKILL.md' ? `${own ? '/foreman:' : ''}${e.name}` : `${e.name}: ${f.name}`, file, { edit: !!src, project: KP, note: 'Rules and lessons inside marked blocks are generated: change those under Rule.' });
  }
  add('Hook', 'machine', 'Guard: what is blocked or asked', path.join(kit, 'hooks', 'guard-rules.json'), { edit: false, note: 'A change here needs a test. Ask Claude, or accept a suggestion.', project: KP, by: 'guard' });

  // this computer
  if (root) add('Project file', 'start', 'Coding folder: rules for every project in it', path.join(root, 'CLAUDE.md'), { edit: true });
  const md = path.join(CLAUDE_DIR, 'CLAUDE.md'), own = readText(md).replace(/<!-- foreman:start -->[\s\S]*?<!-- foreman:end -->/, '').trim();
  if (own) add('Project file', 'start', 'Your own global instructions', md, { text: own, note: 'The kit block in this file is generated and not shown here.' });
  // generated copies: the kit block in the global CLAUDE.md (from the installed kit), and in the source checkout RULES.md and skill rule blocks
  const KS = '<!-- foreman:start -->', KE = '<!-- foreman:end -->', full = readText(md), ks = full.indexOf(KS), ke = full.indexOf(KE);
  const inst = cfg.kitPath && exists(path.join(cfg.kitPath, 'kit', 'VERSION')) ? path.resolve(cfg.kitPath) : path.dirname(KIT);
  if (ks >= 0 && ke > ks) {
    const ver = readText(path.join(inst, 'kit', 'VERSION')).trim(), sv = src && src !== inst ? readText(path.join(src, 'kit', 'VERSION')).trim() : '';
    let tpl = readText(path.join(inst, 'kit', 'templates', 'global-CLAUDE.md')).replaceAll('{{KIT}}', `${inst.replace(/\\/g, '/')}/kit`).replaceAll('{{VERSION}}', ver);
    if (cfg.codingRoot) tpl = tpl.replaceAll('<coding root>', cfg.codingRoot.replace(/\\/g, '/'));
    const have = full.slice(ks + KS.length, ke).trim(), stale = [];
    if (tpl.trim() && have !== tpl.trim()) stale.push('Differs from the installed kit. Run install.mjs again');
    if (sv && ver && sv !== ver) stale.push(`The installed kit is ${ver}; the source is ${sv}. Update this computer`);
    add('Generated copy', 'start', 'Kit block in your global instructions', md, { text: have, key: 'kit-block', stale, note: 'Made by install.mjs from the kit rules. Change the rule, not this block.' });
  }
  if (src) {
    const r = spawnSync(process.execPath, [path.join(src, 'kit', 'scripts', 'rules.mjs'), '--check'], { cwd: src, encoding: 'utf8', timeout: 20000 });
    for (const f of ((r.stderr || '').match(/^stale: (.*?) \(run/m)?.[1] || '').split(', ').filter(Boolean)) add('Generated copy', 'needed', f, path.join(src, f), { project: KP, source: 'kit', key: 'gen', stale: ['Differs from kit/rules and kit/lessons. Run node kit/scripts/rules.mjs'], note: 'Made by rules.mjs. Change kit/rules or kit/lessons, not this file.' });
  }
  const set = readJSON(path.join(CLAUDE_DIR, 'settings.json'), {}), setText = readText(path.join(CLAUDE_DIR, 'settings.json')).split('\n');
  for (const [k, n] of [['deny', 'Always blocked'], ['ask', 'Asks first'], ['allow', 'Runs without asking']]) { const l = set.permissions?.[k] || []; add('Permission', 'machine', `${n}: ${l.length} entries`, path.join(CLAUDE_DIR, 'settings.json'), { text: l.join('\n'), key: k, line: setText.findIndex((x) => x.includes(`"${k}"`)) + 1 || null, by: 'Claude Code' }); }
  for (const [ev, l] of Object.entries(set.hooks || {})) for (const [i, h] of l.entries()) add('Hook', 'machine', `${ev}: ${h.matcher || 'everything'}`, path.join(CLAUDE_DIR, 'settings.json'), { text: `Runs a program before or after a step. ${h.hooks?.length || 0} command(s).`, key: `${ev}${i}`, by: 'Claude Code' });
  if (set.outputStyle) add('Setting', 'start', `Output style: ${set.outputStyle}`, path.join(CLAUDE_DIR, 'settings.json'), { text: 'The style text is built into Claude Code or a plugin.', key: 'style' });
  add('Setting', 'machine', 'Kit settings of this computer', path.join(CLAUDE_DIR, 'foreman.local.json'), { text: Object.keys(localConfig()).filter((k) => k !== '_doc').join(', '), note: 'Names only.' });
  { const a = accountStep(cfg.kitPath ? path.resolve(cfg.kitPath) : path.dirname(KIT)); /* the installed kit, which install.mjs re-runs */ add('Claude app', 'start', 'Your personal instructions', '', { place: a.place, text: a.lines.join('\n'), key: 'account', note: `This page cannot read them. ${a.before} Paste these lines there. ${a.after}` }); }
  const uf = userFiles(cfg);
  for (const u of uf.filter((x) => x.scope === 'skill')) add('Skill', 'needed', u.name, u.file, { note: 'Installed from outside. An update would undo a change.' });
  for (const u of uf.filter((x) => x.scope === 'output_style')) add('Setting', 'needed', `Output style file: ${path.basename(u.file, '.md')}`, u.file, { edit: true, note: 'Read only when this style is chosen.' });
  for (const u of uf.filter((x) => x.scope === 'agent')) add('Agent', 'needed', path.basename(u.file), u.file, { edit: true });
  const plug = readJSON(path.join(CLAUDE_DIR, 'plugins', 'installed_plugins.json'), {}).plugins || {};
  for (const [n, v] of Object.entries(plug)) if (!n.startsWith('foreman@')) for (const e of ls(path.join(v[0]?.installPath || '', 'skills'))) { const f = path.join(v[0].installPath, 'skills', e.name, 'SKILL.md'); if (exists(f)) add('Skill', 'needed', `${e.name} (plugin ${n.split('@')[0]})`, f, { note: 'From a plugin. An update would undo a change.' }); }
  for (const e of ls(path.join(CLAUDE_DIR, 'scheduled-tasks'))) { const f = path.join(CLAUDE_DIR, 'scheduled-tasks', e.name, 'SKILL.md'); if (exists(f)) add('Scheduled task', 'needed', e.name, f, { edit: true }); }
  for (const u of uf.filter((x) => x.scope === 'memory')) {
    const enc = (p) => p.replace(/[^A-Za-z0-9]/g, '-'), rest = root && u.dir.startsWith(enc(root)) ? u.dir.slice(enc(root).length + 1) : '';
    add('Memory', 'project', u.index ? `Index of ${rest || 'the coding folder'}` : path.basename(u.file, '.md'), u.file, { edit: true, project: rest });
  }
  const mcp = (o, file, note, project = '') => { for (const [n, c] of Object.entries(o || {})) add('MCP server', 'needed', n, file, { text: `${c.url ? 'Web address' : 'Program on this computer'}. ${note}`, key: n + note, project, note: 'Keys and settings are hidden.' }); };
  const cj = readJSON(path.join(HOME, '.claude.json'), {});
  mcp(cj.mcpServers, path.join(HOME, '.claude.json'), 'For every project.');
  for (const [p, c] of Object.entries(cj.projects || {})) if (Object.keys(c.mcpServers || {}).length) mcp(c.mcpServers, path.join(HOME, '.claude.json'), `Only in ${show(p)}.`, under(p) ? show(p) : '');
  add('MCP server', 'needed', 'Connectors of your Claude account', '', { place: 'Claude app, Settings, Connectors', text: '', note: 'They live in your account, so this page cannot list them.' });

  // projects
  const projects = projectDirs(cfg).map((d) => projectName(d, cfg)), listed = new Set();
  const owner = (dir) => projects.find((p) => dir === p || dir.startsWith(`${p}/`)) || '';
  const walk = (dir, depth) => {
    for (const e of ls(dir)) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { if (depth < 7 && !e.isSymbolicLink() && !SKIP.has(e.name) && !/worktrees$/.test(e.name) && !/^_?archived?(_apps)?([-_].*)?$/i.test(e.name)) walk(p, depth + 1); continue; }
      if (roots.some((r) => p === path.join(r, 'CLAUDE.md')) || listed.has(p)) continue;
      const rel = show(p), pr = owner(show(dir)), o = { project: pr, edit: true, source: 'project' }, inKit = p.startsWith(kit + path.sep);
      if (inKit) continue;
      listed.add(p);
      if (/^CLAUDE(\.local)?\.md$/.test(e.name)) add('Project file', 'project', show(dir), p, o);
      else if (/^(AGENTS|GEMINI)\.md$|^\.(cursor|windsurf)rules$|^copilot-instructions\.md$/.test(e.name) || /\/\.cursor\/rules\//.test(rel)) add('Other AI tools', 'project', rel, p, o);
      else if (/\/\.claude\/rules\/.*\.md$/.test(rel)) add('Path rule', 'project', rel, p, o);
      else if (/\/\.claude\/skills\/[^/]+\/SKILL\.md$/.test(rel)) add('Skill', 'needed', `${path.basename(dir)} (${pr})`, p, o);
      else if (/\/\.claude\/agents\/.*\.md$/.test(rel)) add('Agent', 'needed', `${e.name} (${pr})`, p, o);
      else if (/\/\.claude\/commands\/.*\.md$/.test(rel)) add('Command', 'needed', `${e.name} (${pr})`, p, o);
      else if (/\/\.claude\/gate$/.test(rel)) add('Test gate', 'machine', pr, p, { ...o, by: 'gate.mjs' });
      else if (/\/\.githooks\/|\/\.husky\/[^_.]/.test(rel)) add('Hook', 'machine', `Git: ${e.name} (${pr})`, p, { ...o, edit: false, by: 'git' });
      else if (e.name === '.mcp.json') mcp(readJSON(p, {}).mcpServers, p, 'Only in this project.', pr);
      else if (e.name === 'STATUS.md') add('Status', 'state', rel, p, { ...o, nested: show(dir) !== pr });
      else if (/^(HANDOFF|STATE)\.md$/.test(e.name) || /\/pending_work\/.*\.md$/.test(rel)) add('Old handoff', 'state', rel, p, o);
      else if (/docs\/programs\/[^/]+\/(plan\.md|briefs\/.*\.md)$/.test(rel)) add('Plan or brief', 'state', rel, p, { ...o, edit: false, noText: true, note: 'Work notes of a program. Open the file to read it.' });
    }
  };
  for (const r of roots) walk(r, 0);
  const same = new Map();
  for (const e of out) if (e.source === 'project' && /^(Project file|Other AI tools)$/.test(e.type) && e.words > 50) { const k = hash(e.text); (same.get(k) || same.set(k, []).get(k)).push(e); }
  for (const l of same.values()) if (new Set(l.map((e) => e.project)).size > 1) for (const e of l) Object.assign(e, { edit: false, template: l.length, note: `The same file is in ${l.length} places: a copy of a template. Change it where it comes from, not here.` });
  return { entries: out, projects, root, source: src, show };
}

// repeats, conflicts, retired ids, long files, the same sentence in two files, and generated copies out of date
export function problems(inv) {
  const out = [], rules = inv.entries.filter((e) => e.type === 'Rule'), C = readJSON(path.join(KIT, 'conflicts.json'), { rules: [] }).rules;
  const norm = (s) => new Set(s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' '));
  const cut = (t) => t.split(/(?<=[.;:])\s+|\n/).map((s) => s.replace(/^[\s>*#-]+/, '')).filter((s) => words(s) > 5);
  const rs = rules.flatMap((r) => cut(r.text).map((s) => [r.key, norm(s)]));
  const same = (a, b) => { let n = 0; for (const x of a) if (b.has(x)) n++; return n / (a.size + b.size - n); };
  const gone = new Map([...readText(path.join(inv.source || path.dirname(KIT), 'kit', 'rules', 'RETIRED.md')).matchAll(/^- ([A-Z]+\d+): (.*)$/gm)].map((m) => [m[1], m[2]]));
  const seen = new Map(); // sentence -> first place it was found, for "Twice"
  for (const e of inv.entries) {
    for (const why of e.stale || []) out.push({ kind: 'Out of date', id: e.id, text: why, save: 0 });
    if (e.template) continue; // a template copy is changed at its source (E09)
    if (!['Project file', 'Path rule', 'Memory', 'Other AI tools'].includes(e.type)) { if (e.type === 'Status' && !e.nested && e.text.trimEnd().split('\n').length > 40) out.push({ kind: 'Too long', id: e.id, text: `${e.text.trimEnd().split('\n').length} lines; about 30 is the aim`, save: 0 }); continue; }
    const at = e.text.split('\n'); let inKit = false;
    at.forEach((l, i) => {
      // the kit's own block in a CLAUDE.md is generated: never a problem to fix there
      if (/<!-- (mithtech-kit|foreman)(:start| |:project)/.test(l)) inKit = true; if (inKit) { if (/<!-- (mithtech-kit|foreman):end -->/.test(l)) inKit = false; return; }
      for (const m of l.matchAll(/\brules? ([A-Z]\d\d)\b/g)) if (gone.has(m[1]) && !rules.some((r) => r.key === m[1])) out.push({ kind: 'Outdated', id: e.id, line: i + 1, text: `Names rule ${m[1]}, which is retired: ${gone.get(m[1])}`, quote: l.trim().slice(0, 200), save: 0 });
      for (const c of C) if (c.scopes.includes(e.type === 'Memory' ? 'memory' : 'claude_md') && new RegExp(c.re, 'i').test(l.replace(/\[\[[^\]]*\]\]|`[^`]*`/g, ''))) out.push({ kind: 'Conflict', id: e.id, line: i + 1, rule: c.rule, text: `May contradict rule ${c.rule}`, quote: l.trim().slice(0, 200), save: 0 });
      if (words(l) > 5) for (const s of cut(l)) {
        const n = norm(s), hit = rs.find(([, r]) => same(n, r) > 0.7);
        if (hit) { out.push({ kind: 'Repeat', id: e.id, line: i + 1, rule: hit[0], text: `Says the same as rule ${hit[0]}`, quote: l.trim().slice(0, 200), save: words(s) }); break; }
        // the same sentence in two files Claude reads in one session; copies for other AI tools and two memories (the memory merge) are left out
        if (e.type === 'Other AI tools') continue;
        const k = [...n].sort().join(' '), me = { id: e.id, place: e.place, when: e.when, type: e.type, project: e.project, dir: path.dirname(e.file || '') }, l0 = seen.get(k) || [];
        const together = (a) => a.id !== e.id && !(a.type === 'Memory' && e.type === 'Memory') && (a.when === 'start' || e.when === 'start' || (a.project === e.project && (a.type === 'Memory' || e.type === 'Memory' || me.dir.startsWith(a.dir + path.sep) || a.dir.startsWith(me.dir + path.sep) || a.dir === me.dir)));
        const first = l0.find(together); l0.push(me); seen.set(k, l0);
        if (first) { out.push({ kind: 'Twice', id: e.id, line: i + 1, text: `Also in ${first.place}. Keep it in one place`, quote: l.trim().slice(0, 200), save: words(s) }); break; }
      }
    });
    if (e.type === 'Project file' && e.words > 1000) out.push({ kind: 'Too long', id: e.id, text: `${e.words} words, read in every session there`, save: e.words - 600 });
  }
  const rank = { Conflict: 0, 'Out of date': 1, Repeat: 2, Twice: 3, Outdated: 4, 'Too long': 5 };
  return out.sort((a, b) => rank[a.kind] - rank[b.kind] || b.save - a.save);
}

// ---------- fixes: the new text of a file for some of its problems, or null when a person must decide ----------
// Repeat and Outdated: the line goes. Conflict: the line becomes the kit rule. Too long: no automatic fix.
export const FIXABLE = new Set(['Repeat', 'Outdated', 'Conflict']);
export function fixText(text, items, ruleText = {}) {
  const at = text.split('\n'), todo = items.filter((p) => FIXABLE.has(p.kind) && p.line >= 1 && p.line <= at.length);
  if (!todo.length) return null;
  const drop = new Set(), put = new Map();
  for (const p of todo) {
    if (p.kind === 'Conflict' && p.rule) put.set(p.line - 1, `${(at[p.line - 1].match(/^\s*([-*]\s+)?/) || [''])[0]}[kit] ${p.rule}${ruleText[p.rule] ? ` ${ruleText[p.rule]}` : ''}`);
    else drop.add(p.line - 1);
  }
  const out = [], change = [];
  at.forEach((l, i) => { if (drop.has(i)) { change.push({ line: i + 1, old: l, new: null }); return; } if (put.has(i)) { change.push({ line: i + 1, old: l, new: put.get(i) }); out.push(put.get(i)); return; } out.push(l); });
  return { text: out.join('\n'), change };
}
