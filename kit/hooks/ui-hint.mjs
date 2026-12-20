#!/usr/bin/env node
// PreToolUse hint for E26 (report only, never blocks): the first computer-use or Chrome tool call of a session
// gets one line asking to move every monitor to an empty desktop. Later calls stay silent. Fails open (exit 0).
import fs from 'node:fs';
import path from 'node:path';
import { CLAUDE_DIR, readStdin } from '../lib/common.mjs';

export const HINT = 'Foreman E26: before a computer-use or Chrome test, move every monitor to an empty desktop (Mission Control). Never test over open windows. Built-in browser and simulator captures need no move.';

try {
  const input = JSON.parse(readStdin() || '{}');
  const tool = String(input.tool_name || '');
  if (/^mcp__(computer-use|claude-in-chrome|remote-devices__computer)__/.test(tool)) {
    const sid = String(input.session_id || 'nosession').replace(/[^\w.-]/g, '_').slice(0, 80);
    const dir = path.join(CLAUDE_DIR, 'foreman', 'ui-hint');
    const mark = path.join(dir, sid);
    if (!fs.existsSync(mark)) {
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(mark, new Date().toISOString());
      process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: HINT } }) + '\n');
    }
  }
} catch { /* fail open */ }
process.exit(0);
