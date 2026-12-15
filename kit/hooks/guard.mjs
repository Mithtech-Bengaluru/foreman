#!/usr/bin/env node
// PreToolUse guard: blocks force-push, prod migrations, secret reads,
// vendored edits, and (in worker sessions) edits outside .claude/owns.txt.
// Exit 2 + stderr blocks the call in every permission mode, bypassPermissions included.
import fs from 'node:fs';
import path from 'node:path';
import { decide } from '../lib/guard.mjs';
import { readStdin, CLAUDE_DIR } from '../lib/common.mjs';

let input = {};
try { input = JSON.parse(readStdin() || '{}'); } catch { process.exit(0); }

let d = null;
try { d = decide(input); } catch (e) {
  // A broken guard must not stop work; report it once on stderr.
  process.stderr.write(`mithtech guard error: ${e.message}\n`);
  process.exit(0);
}

if (!d) process.exit(0);
// Report only, for Foreman: which rule blocked or asked, and the call's id (never the command text). A failed write changes nothing.
if (d.decision !== 'allow') try {
  const f = path.join(CLAUDE_DIR, 'mithtech-kit', 'guard.jsonl');
  try { if (fs.statSync(f).size > 2e6) fs.renameSync(f, `${f}.1`); } catch { /* new file */ }
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.appendFileSync(f, `${JSON.stringify({ t: new Date().toISOString(), id: input.tool_use_id || '', d: d.decision, tool: input.tool_name || '', why: String(d.reason || '').replace(/^Mithtech kit: /, '').replace(/ If this block is wrong.*/s, '').slice(0, 200), cwd: input.cwd || '' })}\n`);
} catch { /* the guard decides the same either way */ }
if (d.decision === 'deny') {
  process.stderr.write(d.reason + '\n');
  process.exit(2);
}
// ask: force a confirmation even when allow rules match; allow: pre-approve a narrow safe case (dev-site bench)
process.stdout.write(JSON.stringify({
  hookSpecificOutput: {
    hookEventName: 'PreToolUse',
    permissionDecision: d.decision === 'allow' ? 'allow' : 'ask',
    permissionDecisionReason: d.reason,
  },
}));
process.exit(0);
