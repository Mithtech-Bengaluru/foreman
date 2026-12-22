// History of test runs on this computer, and passes that still hold. One JSON line per run; nothing leaves the computer.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { CLAUDE_DIR, git, readText } from './common.mjs';

const FILE = () => path.join(CLAUDE_DIR, 'foreman', 'runs.jsonl');
export function record(r) {
  try {
    fs.mkdirSync(path.dirname(FILE()), { recursive: true });
    fs.appendFileSync(FILE(), JSON.stringify({ at: new Date().toISOString(), ...r }) + '\n');
    if (fs.statSync(FILE()).size > 2e6) fs.writeFileSync(FILE(), readText(FILE()).split('\n').slice(-3000).join('\n'));
  } catch { /* history is extra */ }
}
export const history = (n = 200) => readText(FILE()).split('\n').filter(Boolean).slice(-n).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean).reverse();
// Everything the repo holds right now: commit, changes and new files. Same value = same code.
export function state(top) {
  const h = crypto.createHash('sha1').update(git(top, 'rev-parse', 'HEAD').out).update(git(top, 'diff', 'HEAD', '--binary').out);
  for (const f of git(top, '-c', 'core.quotePath=false', 'ls-files', '--others', '--exclude-standard').out.split('\n').filter(Boolean)) { h.update(f); try { h.update(fs.readFileSync(path.join(top, f))); } catch { /* gone */ } }
  return h.digest('hex');
}
// a pass of the same command on the same code, under 2 hours old
export const stillGood = (st, cmd) => history(400).find((r) => r.state === st && r.cmd === cmd && r.ok && Date.now() - Date.parse(r.at) < 72e5);

// Bugs found after the gate passed, by the kind of check that would have caught them (rule E06)
export const ESCAPE_KINDS = ['browser', 'permission', 'live-setup', 'connection', 'logic', 'data', 'other'];
const ESC = () => path.join(CLAUDE_DIR, 'foreman', 'escaped.jsonl');
export function recordEscaped(kind, what, project) {
  if (!ESCAPE_KINDS.includes(kind)) throw new Error(`kind must be one of ${ESCAPE_KINDS.join(', ')}`);
  if (!String(what || '').trim()) throw new Error('say what the bug was in one line');
  fs.mkdirSync(path.dirname(ESC()), { recursive: true });
  fs.appendFileSync(ESC(), JSON.stringify({ at: new Date().toISOString(), project, kind, what: String(what).trim().slice(0, 300) }) + '\n');
}
export function escaped(days = 14) {
  const l = readText(ESC()).split('\n').filter(Boolean).map((x) => { try { return JSON.parse(x); } catch { return null; } }).filter((x) => x && Date.now() - Date.parse(x.at) < days * 864e5), kinds = {};
  for (const x of l) kinds[x.kind] = (kinds[x.kind] || 0) + 1;
  return { n: l.length, kinds };
}
