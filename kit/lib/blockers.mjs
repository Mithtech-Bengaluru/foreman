// Problems in hooks, permissions and blockers, for Foreman. Report only: reads files, the guard's own log and the
// session records of the last days; changes nothing and adds nothing to sessions.
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { CLAUDE_DIR, HOME, exists, readText, readJSON, localConfig } from './common.mjs';
import { scanConflicts } from './conflicts.mjs';
import { decide } from './guard.mjs';

const GUARD_LOG = () => path.join(CLAUDE_DIR, 'mithtech-kit', 'guard.jsonl');
const SCRIPT = /(["']?)((?:\/|~\/|[A-Za-z]:[\\/])[^"'\s]+\.(?:mjs|cjs|js|py|sh|ts))\1/;
const show = (p) => (p.startsWith(HOME + path.sep) ? `~${p.slice(HOME.length)}` : p).split(path.sep).join('/');
const ruleOf = (t) => (String(t).match(/\brules? ([A-Z]{1,2}\d\d)\b/) || [])[1] || '';

/** Every settings file that can hold hooks or permissions, with its parsed content or its parse error. */
export function settingsFiles(projectDirs = []) {
  const files = [path.join(CLAUDE_DIR, 'settings.json'), path.join(CLAUDE_DIR, 'settings.local.json')];
  for (const d of projectDirs) for (const f of ['settings.json', 'settings.local.json']) files.push(path.join(d, '.claude', f));
  return files.filter(exists).map((file) => { const t = readText(file).trim(); if (!t) return { file, json: {} }; try { return { file, json: JSON.parse(t) }; } catch (e) { return { file, error: e.message }; } });
}

/** Hooks from settings files and enabled plugins: { event, matcher, command, from } */
export function hooks(sets, cfgDir = CLAUDE_DIR) {
  const out = [], add = (o, from, root) => { for (const [event, l] of Object.entries(o || {})) for (const h of l || []) for (const c of h.hooks || []) if (c.command) out.push({ event, matcher: h.matcher || '', command: root ? c.command.replaceAll('${CLAUDE_PLUGIN_ROOT}', root) : c.command, from }); };
  for (const s of sets) if (s.json) add(s.json.hooks, show(s.file));
  const on = readJSON(path.join(cfgDir, 'settings.json'), {}).enabledPlugins || {};
  for (const [name, v] of Object.entries(readJSON(path.join(cfgDir, 'plugins', 'installed_plugins.json'), {}).plugins || {})) {
    if (on[name] === false) continue; const root = v[0]?.installPath; if (!root) continue;
    add(readJSON(path.join(root, 'hooks', 'hooks.json'), {}).hooks, `plugin ${name.split('@')[0]}`, root);
  }
  return out;
}

/** What a shell command would meet: the kit guard's real decision, then the settings rules that match it. */
export function tryCommand(command, cwd, sets = settingsFiles()) {
  const g = decide({ tool_name: 'Bash', tool_input: { command }, cwd: cwd || HOME, permission_mode: 'default' });
  const hit = []; const fits = (rule) => { const m = String(rule).match(/^Bash\((.*)\)$/); if (!m) return false; const r = m[1]; return r.endsWith(':*') || r.endsWith(' *') ? command.startsWith(r.slice(0, -2)) : r === '*' || command === r; };
  for (const s of sets) for (const k of ['deny', 'ask', 'allow']) for (const r of s.json?.permissions?.[k] || []) if (fits(r)) hit.push({ k, rule: r, from: show(s.file) });
  const first = hit.find((x) => x.k === 'deny') || hit.find((x) => x.k === 'ask') || hit.find((x) => x.k === 'allow');
  if (g && g.decision === 'deny') return { answer: 'Blocked', by: 'Kit guard', why: g.reason, rule: ruleOf(g.reason), settings: hit };
  if (first?.k === 'deny') return { answer: 'Blocked', by: `settings.json deny: ${first.rule}`, why: first.from, rule: '', settings: hit };
  if (g && g.decision === 'ask') return { answer: 'Asks first', by: 'Kit guard', why: g.reason, rule: ruleOf(g.reason), settings: hit };
  if (first?.k === 'ask') return { answer: 'Asks first', by: `settings.json ask: ${first.rule}`, why: first.from, rule: '', settings: hit };
  if (g && g.decision === 'allow') return { answer: 'Allowed', by: 'Kit guard', why: g.reason, rule: ruleOf(g.reason), settings: hit };
  return { answer: first ? 'Allowed' : 'Allowed, or asks in the default mode', by: first ? `settings.json allow: ${first.rule}` : 'No kit or settings rule', why: first?.from || '', rule: '', settings: hit };
}

// the guard's log of asks and blocks, and how each call ended in the session records
async function outcomes(ids, days) {
  const since = Date.now() - days * 864e5, res = new Map(), next = new Map(), root = path.join(CLAUDE_DIR, 'projects');
  let dirs = []; try { dirs = fs.readdirSync(root); } catch { return { res, next }; }
  for (const d of dirs) {
    let fl = []; try { fl = fs.readdirSync(path.join(root, d)); } catch { continue; }
    for (const f of fl.filter((x) => x.endsWith('.jsonl'))) {
      const p = path.join(root, d, f); try { if (fs.statSync(p).mtimeMs < since) continue; } catch { continue; }
      let after = null;
      const rl = readline.createInterface({ input: fs.createReadStream(p, 'utf8'), crlfDelay: Infinity });
      for await (const l of rl) {
        if (!l.includes('tool_')) continue;
        let j; try { j = JSON.parse(l); } catch { continue; }
        for (const x of Array.isArray(j.message?.content) ? j.message.content : []) {
          if (x.type === 'tool_use') { if (after) { next.set(after, { name: x.name, id: x.id }); after = null; } continue; }
          if (x.type !== 'tool_result' || !ids.has(x.tool_use_id)) continue;
          const t = typeof x.content === 'string' ? x.content : (x.content || []).map((y) => y.text || '').join(' ');
          res.set(x.tool_use_id, /doesn.t want to proceed|rejected|was denied|user declined/i.test(t) ? 'no' : /hook error|Mithtech kit:/.test(t) && x.is_error ? 'blocked' : 'yes');
          after = x.tool_use_id;
        }
      }
    }
  }
  return { res, next };
}

/** Every problem found, newest kinds first: { kind, title, text, where, n, rule, example } */
export async function blockerProblems({ cfg = localConfig(), projectDirs = [], days = 14 } = {}) {
  const out = [], sets = settingsFiles(projectDirs);
  for (const s of sets.filter((x) => x.error)) out.push({ kind: 'Broken settings', title: `${show(s.file)} is not valid JSON`, text: 'Claude Code ignores this file, its deny rules too.', where: show(s.file), n: 1 });
  const hs = hooks(sets), seen = new Map();
  for (const h of hs) {
    const m = h.command.match(SCRIPT), f = m && m[2].replace(/^~(?=[\\/])/, HOME);
    if (f && !exists(f)) out.push({ kind: 'Broken hook', title: `${h.event} hook points to a missing file`, text: `${show(f)} does not exist, so this hook fails each time it runs.`, where: h.from, n: 1 });
    const key = `${h.event}|${h.matcher}|${(m ? path.basename(m[2]) : h.command).trim()}`;
    if (seen.has(key) && seen.get(key) !== h.from) out.push({ kind: 'Same hook twice', title: `${h.event} ${path.basename(m ? m[2] : h.command)} runs twice`, text: `Registered in ${seen.get(key)} and in ${h.from}.`, where: h.from, n: 2 }); else seen.set(key, h.from);
  }
  for (const c of scanConflicts(cfg, { dry: true }).filter((x) => x.scope === 'settings')) out.push({ kind: 'Skips a kit check', title: c.old, text: c.new.replace(/^\(report only: |\)$/g, ''), where: show(c.file), n: 1 });
  // from the guard's log: blocks worked around right after, and asks that always got a yes
  const since = Date.now() - days * 864e5, log = readText(GUARD_LOG()).split('\n').map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter((x) => x && Date.parse(x.t) >= since);
  if (log.length) {
    const { res, next } = await outcomes(new Set(log.map((x) => x.id).filter(Boolean)), days), by = new Map();
    for (const x of log) { const k = `${x.d}|${x.why}`, g = by.get(k) || { d: x.d, why: x.why, n: 0, yes: 0, no: 0, around: 0 }; g.n++; const r = res.get(x.id); if (r === 'yes') g.yes++; if (r === 'no') g.no++; const nx = next.get(x.id); if (x.d === 'deny' && nx && nx.name === x.tool && res.get(nx.id) !== 'blocked') g.around++; by.set(k, g); }
    for (const g of by.values()) {
      if (g.d === 'ask' && g.n >= 5 && !g.no && g.yes >= g.n * 0.8) out.push({ kind: 'Always yes', title: g.why, text: `Asked ${g.n} times in ${days} days and you said yes each time. It may be a question you do not need.`, n: g.n, rule: ruleOf(g.why) });
      if (g.d === 'deny' && g.around >= 3) out.push({ kind: 'Maybe a wrong block', title: g.why, text: `Blocked ${g.n} times; ${g.around} times the next call did the same job another way.`, n: g.n, rule: ruleOf(g.why) });
    }
  }
  const rank = { 'Broken settings': 0, 'Broken hook': 1, 'Skips a kit check': 2, 'Maybe a wrong block': 3, 'Always yes': 4, 'Same hook twice': 5 };
  return { items: out.sort((a, b) => rank[a.kind] - rank[b.kind] || b.n - a.n), hooks: hs.map(({ command, ...h }) => ({ ...h, script: (command.match(SCRIPT) || [])[2] ? path.basename(command.match(SCRIPT)[2]) : command.replace(/\s+/g, ' ').slice(0, 60) })), logged: log.length };
}
