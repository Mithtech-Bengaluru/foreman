// AI helpers besides Claude: which are on, for what, with which model. One owner: `agents` in the local config.
// Foreman's AI and models screen writes it; the session-start hook prints `line()`; minimax.mjs calls `minimaxAllows()`.
import fs from 'node:fs';
import path from 'node:path';
import { HOME, IS_WIN, exists, localConfig } from './common.mjs';

// The default for every MiniMax use is on (rule E36). Speech is never a MiniMax use (rule V02).
export const MINIMAX_USES = [
  { id: 'copy', name: 'Copy and scripts', what: 'Ads, posts, landing pages, video scripts' },
  { id: 'images', name: 'Images', what: 'Pictures, banners, thumbnails' },
  { id: 'video', name: 'Video', what: 'Short generated clips' },
  { id: 'music', name: 'Music', what: 'Background music' },
  { id: 'seo', name: 'SEO and marketing checks', what: 'Keywords, page and marketing-health checks' },
  { id: 'search', name: 'Web search and image reading', what: 'The minimax-search tools' },
];

// Other AI helpers Foreman looks for. bins: programs on PATH; apps: where each system keeps the app.
const LOCALAPP = process.env.LOCALAPPDATA || path.join(HOME, 'AppData', 'Local');
export const KNOWN = [
  { id: 'codex', name: 'Codex CLI', bins: ['codex'] },
  { id: 'gemini', name: 'Gemini CLI', bins: ['gemini'] },
  { id: 'aider', name: 'Aider', bins: ['aider'] },
  { id: 'opencode', name: 'OpenCode', bins: ['opencode'] },
  { id: 'goose', name: 'Goose', bins: ['goose'] },
  { id: 'qwen', name: 'Qwen Code', bins: ['qwen'] },
  { id: 'cursor-agent', name: 'Cursor CLI', bins: ['cursor-agent'] },
  { id: 'copilot', name: 'GitHub Copilot CLI', bins: ['copilot'] },
  { id: 'amp', name: 'Amp', bins: ['amp'] },
  { id: 'kimi', name: 'Kimi CLI', bins: ['kimi'] },
  { id: 'ollama', name: 'Ollama', bins: ['ollama'], apps: ['/Applications/Ollama.app', path.join(LOCALAPP, 'Programs', 'Ollama')] },
  { id: 'lmstudio', name: 'LM Studio', bins: ['lms'], apps: ['/Applications/LM Studio.app', path.join(LOCALAPP, 'Programs', 'LM Studio')] },
  { id: 'cursor', name: 'Cursor', apps: ['/Applications/Cursor.app', path.join(LOCALAPP, 'Programs', 'cursor')], bins: ['cursor'] },
  { id: 'windsurf', name: 'Windsurf', apps: ['/Applications/Windsurf.app', path.join(LOCALAPP, 'Programs', 'Windsurf')], bins: ['windsurf'] },
  { id: 'chatgpt', name: 'ChatGPT', apps: ['/Applications/ChatGPT.app', path.join(LOCALAPP, 'Programs', 'ChatGPT')] },
];

/** First match of a program name on PATH, without starting a shell. */
export function onPath(bin, env = process.env) {
  const ext = IS_WIN ? (env.PATHEXT || '.EXE;.CMD;.BAT').split(';').map((x) => x.toLowerCase()) : [''];
  for (const d of (env.PATH || env.Path || '').split(path.delimiter)) for (const e of ext) { const p = path.join(d, bin + e); try { if (fs.statSync(p).isFile()) return p; } catch { /* not here */ } }
  return null;
}
export function detect(known = KNOWN, env = process.env) {
  return known.map((k) => { const app = (k.apps || []).find((a) => exists(a)), bin = !app && (k.bins || []).map((b) => onPath(b, env)).find(Boolean); return { id: k.id, name: k.name, kind: app ? 'app' : 'program', where: app || bin || '', found: !!(app || bin) }; });
}

/** The saved choices, with defaults filled in. */
export function choices(cfg = localConfig()) {
  const a = cfg.agents || {}, m = a.minimax || {};
  return { minimax: { on: m.on !== false, uses: Object.fromEntries(MINIMAX_USES.map((u) => [u.id, m.uses?.[u.id] !== false])) }, others: a.others || {} };
}

/** Is this MiniMax use allowed? { ok, why } */
export function minimaxAllows(use, cfg = localConfig()) {
  const c = choices(cfg).minimax, u = MINIMAX_USES.find((x) => x.id === use);
  if (!c.on) return { ok: false, why: 'MiniMax is off in Foreman (AI and models). Do this work without MiniMax.' };
  if (u && !c.uses[use]) return { ok: false, why: `MiniMax is off for ${u.name.toLowerCase()} in Foreman (AI and models). Do this work without MiniMax.` };
  return { ok: true, why: '' };
}

/** The one session-start line, or '' when every choice is the default and no other helper is on. */
export function line(cfg = localConfig(), names = Object.fromEntries(KNOWN.map((k) => [k.id, k.name]))) {
  const c = choices(cfg), parts = [];
  const off = MINIMAX_USES.filter((u) => !c.minimax.uses[u.id]).map((u) => u.name.toLowerCase());
  if (!c.minimax.on) parts.push('MiniMax is off: do creative and marketing work yourself');
  else if (off.length) parts.push(`MiniMax is off for ${off.join(', ')}: do those yourself`);
  const on = Object.entries(c.others).filter(([, o]) => o?.on);
  for (const [id, o] of on) parts.push(`${names[id] || id} may be used${o.use ? ` for: ${o.use}` : ''}${o.model ? ` (model ${o.model})` : ''}`);
  if (!parts.length) return '';
  return `agents (set in Foreman): ${parts.join('. ')}.${on.length ? ' Use no other AI helper.' : ''}`;
}

/** Merge a Foreman save into the config. Only known ids; text is cut short. */
export function merge(cfg, { minimax, others }) {
  const a = { ...(cfg.agents || {}) };
  if (minimax) a.minimax = { on: !!minimax.on, uses: Object.fromEntries(MINIMAX_USES.map((u) => [u.id, minimax.uses?.[u.id] !== false])) };
  if (others) { const ids = new Set(KNOWN.map((k) => k.id)), o = { ...(a.others || {}) }; for (const [id, v] of Object.entries(others)) if (ids.has(id)) o[id] = { on: !!v.on, use: String(v.use || '').replace(/\s+/g, ' ').trim().slice(0, 200), model: String(v.model || '').replace(/[^\w.:/@-]/g, '').slice(0, 60) }; a.others = o; }
  return { ...cfg, agents: a };
}
