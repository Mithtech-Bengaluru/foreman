// A "Foreman" shortcut, so people who never open a terminal can start it with a double-click.
// macOS: ~/Desktop/Foreman.command. Windows: Desktop\Foreman.cmd. Linux: ~/.local/share/applications/foreman.desktop.
// Each finds node on PATH first, so a Node upgrade does not break it, and falls back to the node that made it.
// The window that opens shows Foreman's address; closing it stops Foreman. The installer makes it; uninstall removes it.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

// Windows can move the Desktop (OneDrive): ask the registry, then fall back to the usual places.
function winDesktop(home) {
  const r = spawnSync('reg', ['query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\User Shell Folders', '/v', 'Desktop'], { encoding: 'utf8', windowsHide: true });
  const m = (r.stdout || '').match(/Desktop\s+REG_\w+\s+(.+)/), d = m && m[1].trim().replace(/%([^%]+)%/g, (_, v) => process.env[v] || '');
  return [d, path.join(home, 'OneDrive', 'Desktop'), path.join(home, 'Desktop')].find((x) => x && fs.existsSync(x)) || path.join(home, 'Desktop');
}

export function shortcutFile({ home, platform = process.platform }) {
  if (platform === 'darwin') return path.join(home, 'Desktop', 'Foreman.command');
  if (platform === 'win32') return path.join(winDesktop(home), 'Foreman.cmd');
  return path.join(home, '.local', 'share', 'applications', 'foreman.desktop');
}

export function shortcutText({ foreman, node, platform = process.platform }) {
  const q = (s) => `"${s}"`;
  if (platform === 'win32') return ['@echo off', 'title Foreman', 'where node >nul 2>nul', `if %errorlevel%==0 (node ${q(foreman)}) else (${q(node)} ${q(foreman)})`, 'pause', ''].join('\r\n');
  const sh = `if command -v node >/dev/null 2>&1; then exec node '${foreman}'; else exec '${node}' '${foreman}'; fi`;
  if (platform === 'darwin') return `#!/bin/sh\n# Foreman, the Mithtech kit's app. Closing this window stops it.\n${sh}\n`;
  return ['[Desktop Entry]', 'Type=Application', 'Name=Foreman', 'Comment=See and manage the Mithtech kit', `Exec=sh -c "${sh.replace(/"/g, '\\"')}"`, 'Terminal=true', 'Categories=Development;', ''].join('\n');
}

/** Write the shortcut. Returns its path. */
export function makeShortcut({ home, kit, node = process.execPath, platform = process.platform }) {
  const f = shortcutFile({ home, platform }), foreman = path.join(kit, 'foreman.mjs');
  if (/'/.test(foreman + node) && platform !== 'win32') throw new Error('the kit path holds a quote; start Foreman with node kit/foreman.mjs');
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, shortcutText({ foreman, node, platform }), { mode: 0o755 });
  if (platform !== 'win32') fs.chmodSync(f, 0o755);
  return f;
}

/** Remove the shortcut if it is ours. Returns its path or null. */
export function removeShortcut({ home, platform = process.platform }) {
  const f = shortcutFile({ home, platform });
  try { if (!/foreman\.mjs/.test(fs.readFileSync(f, 'utf8'))) return null; fs.rmSync(f); return f; } catch { return null; }
}
