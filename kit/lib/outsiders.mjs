// Skills, plugins and MCP servers on this computer that do not come from the kit, and their removal with a copy kept.
// Skills go to ~/.claude/skills/.trash; a plugin keeps its install line; an MCP server keeps its settings without secret values.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { CLAUDE_DIR, HOME, readJSON, writeJSON, localConfig, saveLocalConfig, run } from './common.mjs';
import { SKILLS_DIR, loadState, saveState, trash } from './skills.mjs';
import { SERVERS } from '../scripts/minimax.mjs';

const id = (k, n) => crypto.createHash('sha1').update(`${k}|${n}`).digest('hex').slice(0, 12);
const ls = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }); } catch { return []; } };
const KIT_MCP = new Set(Object.values(SERVERS).map((s) => s.name));
export const COPIES = path.join(CLAUDE_DIR, 'mithtech-kit', 'removed');
const CJ = () => path.join(HOME, '.claude.json');
const show = (p) => (p.startsWith(HOME + path.sep) ? `~${p.slice(HOME.length)}` : p).split(path.sep).join('/');

export function list() {
  const out = [], synced = loadState().installed;
  for (const e of ls(SKILLS_DIR)) if (e.isDirectory() && !e.name.startsWith('.') && fs.existsSync(path.join(SKILLS_DIR, e.name, 'SKILL.md'))) {
    const s = synced[e.name];
    out.push({ id: id('skill', e.name), kind: 'Skill', name: e.name, where: show(path.join(SKILLS_DIR, e.name)), how: s ? 'Synced from your skills list' : '', back: s ? 'This computer stops getting it from the skills list. For every computer, run: node <kit>/scripts/skills.mjs remove ' + e.name : 'The folder moves to ~/.claude/skills/.trash; move it back to restore it.' });
  }
  for (const [n, v] of Object.entries(readJSON(path.join(CLAUDE_DIR, 'plugins', 'installed_plugins.json'), {}).plugins || {})) if (!n.startsWith('mithtech@')) {
    const [name, market] = n.split('@'); out.push({ id: id('plugin', n), kind: 'Plugin', name, key: n, where: `${market || 'local'}${v[0]?.version ? `, version ${v[0].version}` : ''}`, back: `Install it again with: claude plugin install ${n}` });
  }
  const cj = readJSON(CJ(), {});
  for (const n of Object.keys(cj.mcpServers || {})) if (!KIT_MCP.has(n)) out.push({ id: id('mcp', `user|${n}`), kind: 'MCP server', name: n, scope: 'user', where: 'Every project (~/.claude.json)', back: 'Its settings are kept without secret values in the copy folder.' });
  for (const [p, c] of Object.entries(cj.projects || {})) for (const n of Object.keys(c.mcpServers || {})) if (!KIT_MCP.has(n)) out.push({ id: id('mcp', `${p}|${n}`), kind: 'MCP server', name: n, scope: 'local', project: p, where: `Only in ${show(p)}`, back: 'Its settings are kept without secret values in the copy folder.' });
  return out;
}

// keep what restores a server, never a key: env values and headers become a note
const scrub = (c) => ({ ...c, ...(c.env ? { env: Object.fromEntries(Object.keys(c.env).map((k) => [k, '(was set; not copied)'])) } : {}), ...(c.headers ? { headers: Object.fromEntries(Object.keys(c.headers).map((k) => [k, '(was set; not copied)'])) } : {}) });

/** Remove the picked ids. Returns [{ id, name, ok, why }]. claude: the Claude Code program (the tests set a stand-in). */
export function remove(ids, { claude = process.env.MITHTECH_CLAUDE_BIN || 'claude' } = {}) {
  const all = list(), dir = path.join(COPIES, new Date().toISOString().replace(/[:.]/g, '-')), done = [], kept = [];
  for (const x of all.filter((y) => ids.includes(y.id))) {
    try {
      if (x.kind === 'Skill') {
        const st = loadState();
        if (st.installed[x.name]) { const c = localConfig(); saveLocalConfig({ ...c, skillsExclude: [...new Set([...(c.skillsExclude || []), x.name])] }); delete st.installed[x.name]; saveState(st); }
        const to = trash(x.name); if (!to) throw new Error('it is gone already'); kept.push({ kind: x.kind, name: x.name, copy: to });
      } else if (x.kind === 'Plugin') {
        const r = run(claude, ['plugin', 'uninstall', x.key]); if (r.code) throw new Error((r.err || r.out).split('\n')[0] || 'claude plugin uninstall failed');
        kept.push({ kind: x.kind, name: x.key, restore: `claude plugin install ${x.key}` });
      } else {
        const cj = readJSON(CJ(), {}), conf = x.scope === 'user' ? cj.mcpServers?.[x.name] : cj.projects?.[x.project]?.mcpServers?.[x.name];
        const r = run(claude, ['mcp', 'remove', '-s', x.scope, x.name], x.project ? { cwd: x.project } : {}); if (r.code) throw new Error((r.err || r.out).split('\n')[0] || 'claude mcp remove failed');
        kept.push({ kind: x.kind, name: x.name, scope: x.scope, project: x.project || '', settings: conf ? scrub(conf) : null });
      }
      done.push({ id: x.id, name: x.name, ok: true });
    } catch (e) { done.push({ id: x.id, name: x.name, ok: false, why: e.message }); }
  }
  for (const i of ids) if (!done.some((d) => d.id === i)) done.push({ id: i, name: i, ok: false, why: 'it changed since the list was made' });
  if (kept.length) { fs.mkdirSync(dir, { recursive: true }); writeJSON(path.join(dir, 'removed.json'), kept); }
  return done;
}
