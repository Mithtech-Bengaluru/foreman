// Run a command with its full output in a log file; print one line on a pass and only the failures otherwise.
// Claude reads what is printed, so a green run costs one line instead of the whole test output.
import fs from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';

const BAD = /\bFAIL(ED|URE)?\b|\bERROR\b|\berror(\[|:)|^\s*[✗✘×]|\bnot ok\b|panicked at|AssertionError|Traceback|\bstale:|out of sync/;
const SUM = /\b\d+(\/\d+)?\s+(tests?\s+)?(passed|passing)\b|\btest result: ok\b|^\s*Tests\s+\d+|\bRan \d+ tests?\b/i;
const plain = (s) => s.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '').replace(/\r(?!\n)/g, '\n');

// { code, text, secs }; cmd is a shell line, or [program, ...args]
export function runLogged(cmd, log, opts = {}) {
  const fd = fs.openSync(log, 'w'), t0 = Date.now();
  let r;
  try {
    r = Array.isArray(cmd) ? spawnSync(cmd[0], cmd.slice(1), { ...opts, stdio: ['ignore', fd, fd] })
      : spawnSync(cmd, { ...opts, shell: true, stdio: ['ignore', fd, fd] });
  } finally { fs.closeSync(fd); }
  if (r.error) fs.appendFileSync(log, `\n${r.error.message}\n`);
  return { code: r.status ?? 1, text: plain(fs.readFileSync(log, 'utf8')), secs: Math.round((Date.now() - t0) / 1000) };
}
// the same without blocking, for runs side by side
export function runLoggedAsync(cmd, log, opts = {}) {
  return new Promise((ok) => {
    const fd = fs.openSync(log, 'w'), t0 = Date.now();
    const end = (code, err) => { fs.closeSync(fd); if (err) fs.appendFileSync(log, `\n${err.message}\n`); ok({ code, text: plain(fs.readFileSync(log, 'utf8')), secs: Math.round((Date.now() - t0) / 1000) }); };
    const c = Array.isArray(cmd) ? spawn(cmd[0], cmd.slice(1), { ...opts, stdio: ['ignore', fd, fd] }) : spawn(cmd, { ...opts, shell: true, stdio: ['ignore', fd, fd] });
    let done = false; c.on('error', (e) => { if (!done) { done = true; end(1, e); } }); c.on('close', (code) => { if (!done) { done = true; end(code ?? 1); } });
  });
}
// the last line that counts tests, or ''
export const summary = (text) => (text.split('\n').filter((l) => SUM.test(l)).pop() || '').trim().slice(0, 160);
// lines that name a failure, then the end of the output; never more than about `max` lines
export function failures(text, max = 50) {
  const lines = text.split('\n').map((l) => l.trimEnd()).filter(Boolean);
  const tail = lines.slice(-15), head = [];
  for (const [i, l] of lines.slice(0, -15).entries()) if (BAD.test(l) && head.length < max - 15) head.push(l.slice(0, 300), ...(BAD.test(lines[i + 1] || '') || head.length + 1 >= max - 15 ? [] : [String(lines[i + 1] || '').slice(0, 300)]));
  return [...new Set([...head, ...(head.length ? ['...'] : []), ...tail.map((l) => l.slice(0, 300))])].join('\n');
}
