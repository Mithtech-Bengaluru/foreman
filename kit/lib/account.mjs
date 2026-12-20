// The owner's one step: lines for the Claude account Instructions page, and where that page is on this OS.
// One source for the installer, the setup screen and the Instructions list.
import os from 'node:os';

// The kit folder as this OS's Claude runs it. macOS and Linux: ~/ when under home. Windows: the full path with forward slashes.
export function kitShown(dir, { home = os.homedir(), platform = process.platform } = {}) {
  const fwd = (p) => p.replace(/\\/g, '/'), d = fwd(dir), h = fwd(home).replace(/\/$/, '');
  return platform !== 'win32' && d.startsWith(h + '/') ? `~/${d.slice(h.length + 1)}` : d;
}

export function accountPlace(platform = process.platform) {
  if (platform === 'darwin') return 'Claude app on this Mac: Claude menu > Settings (Cmd+,), then Your Claude > Instructions';
  if (platform === 'win32') return 'Claude app on Windows: Settings (Ctrl+,), then Your Claude > Instructions';
  return 'On Linux, use claude.ai in a browser: Settings > Your Claude > Instructions';
}

export function accountStep(dir, o = {}) {
  const platform = o.platform || process.platform;
  return {
    place: accountPlace(platform),
    lines: [
      'Follow the Foreman rules in ~/.claude/CLAUDE.md (installed from mithtech/foreman).',
      `If they are missing, ask me to run: node ${kitShown(dir, { ...o, platform })}/kit/install.mjs`,
    ],
    before: 'Remove any older Mithtech kit or Foreman lines there first.',
    after: 'Then restart Claude Code.',
    shared: 'The page belongs to your Claude account, so every computer sees it. When another computer keeps the kit in another folder, add its own "ask me to run" line.',
  };
}
