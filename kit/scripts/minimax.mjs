#!/usr/bin/env node
// MiniMax for creative and marketing work (rule E36) and the voice skill. Node only, no dependencies.
//   minimax.mjs mcp media     run the official MiniMax MCP server (image, video, music; its speech tools are unused: voice is VoiceStudio, rule V02)
//   minimax.mjs mcp search    run the MiniMax Token Plan MCP server (web_search, understand_image)
//   minimax.mjs mmx <args>    run the mmx CLI with the key (text chat, search, quota ...)
//   minimax.mjs setup         register both MCP servers in Claude Code (user scope)
//   minimax.mjs doctor        show the settings this computer uses; never prints the key
// Settings: `minimax` in ~/.claude/mithtech-kit.local.json:
//   envFile    file that holds the key (KEY=value lines); read at launch, never copied
//   keyVar     the variable in envFile that holds the key (default MINIMAX_API_KEY_DEV)
//   apiHost    default https://api.minimax.io (global region)
//   outputDir  where MCP files land; default $TTS_OUTPUT (the voice folder)
//   folders    marketing folders MiniMax work may read and write (rule E36)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { LOCAL_CFG, readJSON } from '../lib/common.mjs';
import { minimaxAllows } from '../lib/agents.mjs';

// Pinned versions (both MIT, checked 2026-12-14). Bump deliberately.
export const SERVERS = {
  media: { name: 'minimax', pkg: 'minimax-mcp==0.0.20', bin: 'minimax-mcp' },
  search: { name: 'minimax-search', pkg: 'minimax-coding-plan-mcp==0.0.5', bin: 'minimax-coding-plan-mcp' },
};
const SELF = fileURLToPath(import.meta.url);

/** KEY=value lines; quotes stripped, comments and blanks ignored. */
export function parseEnv(text) {
  const out = {};
  for (const raw of text.split(/\r?\n/)) {
    const m = raw.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    out[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return out;
}

export function settings(cfg = readJSON(LOCAL_CFG, {})) {
  const m = cfg.minimax || {};
  return {
    envFile: m.envFile || null,
    keyVar: m.keyVar || 'MINIMAX_API_KEY_DEV',
    apiHost: (m.apiHost || 'https://api.minimax.io').replace(/\/v1\/?$/, '').replace(/\/$/, ''),
    outputDir: m.outputDir || process.env.TTS_OUTPUT || null,
    folders: m.folders || [],
  };
}

/** The environment a MiniMax process needs. Throws with a plain message when a setting is missing. */
export function childEnv(s, base = process.env) {
  if (!s.envFile) throw new Error(`set minimax.envFile in ${LOCAL_CFG}`);
  if (!fs.existsSync(s.envFile)) throw new Error(`minimax.envFile not found: ${s.envFile}`);
  const key = parseEnv(fs.readFileSync(s.envFile, 'utf8'))[s.keyVar];
  if (!key) throw new Error(`${s.keyVar} is empty or missing in minimax.envFile`);
  if (!s.outputDir) throw new Error(`set minimax.outputDir in ${LOCAL_CFG} or TTS_OUTPUT`);
  return {
    ...base,
    MINIMAX_API_KEY: key,
    MINIMAX_API_HOST: s.apiHost,
    MINIMAX_BASE_URL: s.apiHost,
    MINIMAX_MCP_BASE_PATH: s.outputDir,
    MINIMAX_API_RESOURCE_MODE: 'local',
  };
}

function run(cmd, args, env) {
  const p = spawn(cmd, args, { stdio: 'inherit', env });
  p.on('exit', (code, sig) => process.exit(sig ? 1 : code ?? 1));
  p.on('error', (e) => { console.error(`minimax: ${cmd}: ${e.message}`); process.exit(1); });
}

// The Foreman use behind a command: mcp media serves images, video and music; mmx <kind> one of them.
export function useOf(cmd, rest = []) {
  if (cmd === 'mcp') return rest[0] === 'search' ? ['search'] : ['images', 'video', 'music'];
  if (cmd !== 'mmx') return [];
  const k = (rest.find((a) => !a.startsWith('-')) || '').toLowerCase();
  return [{ text: 'copy', chat: 'copy', search: 'search', vision: 'search', image: 'images', video: 'video', music: 'music' }[k] || 'copy'];
}
/** Refuse when Foreman turned the use off; for several uses, refuse only when all are off. */
export function refusal(cmd, rest, cfg) {
  const u = useOf(cmd, rest); if (!u.length) return null;
  const r = u.map((x) => minimaxAllows(x, cfg)); return r.some((x) => x.ok) ? null : r[0].why;
}

async function main([cmd, ...rest]) {
  const s = settings(), no = refusal(cmd, rest, readJSON(LOCAL_CFG, {}));
  if (no) { console.error(`minimax: ${no}`); process.exit(3); }
  if (cmd === 'mcp') {
    const srv = SERVERS[rest[0]];
    if (!srv) { console.error('usage: minimax.mjs mcp media|search'); process.exit(2); }
    return run('uvx', ['--from', srv.pkg, srv.bin], childEnv(s));
  }
  if (cmd === 'mmx') {
    // mmx reads its key only from a config file: write one owner-only in a temp folder, delete it on exit.
    const env = childEnv(s);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mmx-'));
    fs.chmodSync(dir, 0o700);
    fs.writeFileSync(path.join(dir, 'config.json'), JSON.stringify({ api_key: env.MINIMAX_API_KEY, region: 'global', base_url: s.apiHost, output: 'json' }), { mode: 0o600 });
    const r = spawnSync('mmx', [...rest, '--non-interactive'], { stdio: 'inherit', env: { ...env, MINIMAX_API_KEY: '', MMX_CONFIG_DIR: dir } });
    fs.rmSync(dir, { recursive: true, force: true });
    process.exit(r.status ?? 1);
  }
  if (cmd === 'setup') {
    childEnv(s); // fail early on a missing setting
    for (const srv of Object.values(SERVERS)) {
      spawnSync('claude', ['mcp', 'remove', '-s', 'user', srv.name], { stdio: 'ignore' });
      const kind = srv === SERVERS.media ? 'media' : 'search';
      const r = spawnSync('claude', ['mcp', 'add', '-s', 'user', srv.name, '--', 'node', SELF, 'mcp', kind], { stdio: 'inherit' });
      if (r.status !== 0) process.exit(r.status ?? 1);
    }
    console.log('MiniMax MCP servers registered (user scope). Restart Claude Code to load them.');
    return;
  }
  if (cmd === 'doctor') {
    let keyOk = false; try { childEnv(s); keyOk = true; } catch (e) { console.log(`problem: ${e.message}`); }
    console.log(JSON.stringify({ ...s, envFile: s.envFile ? 'set' : null, key: keyOk ? 'found' : 'missing', servers: SERVERS }, null, 2));
    return;
  }
  console.error('usage: minimax.mjs mcp media|search | mmx <args> | setup | doctor');
  process.exit(2);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(SELF)) {
  main(process.argv.slice(2)).catch((e) => { console.error(`minimax: ${e.message}`); process.exit(1); });
}
