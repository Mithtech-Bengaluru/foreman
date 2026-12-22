#!/usr/bin/env node
// PreToolUse hint for E04 (report only, never blocks): when a question to the user looks covered by an approval or a rule,
// the session reads one line about it. Claude Code delivers that line with the answer, so it helps the next question,
// not this one. It stores nothing; insights.mjs counts the kinds from the transcripts. Fails open (exit 0).
import { readStdin } from '../lib/common.mjs';
import { kindsOf, COVERED } from '../lib/questions.mjs';

try {
  const input = JSON.parse(readStdin() || '{}');
  const kinds = input.tool_name === 'AskUserQuestion' ? [...new Set(kindsOf(input.tool_input))].filter((k) => COVERED[k]) : [];
  if (kinds.length) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: `Foreman (report only): this question looked covered. For the next one: ${kinds.map((k) => COVERED[k]).join('; ')}. If no approval covers it, the question was right. Follow the user's answer.` } }) + '\n');
} catch { /* fail open */ }
process.exit(0);
