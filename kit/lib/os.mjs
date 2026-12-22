// What differs per operating system, for the session start. The one place that picks a system: it loads kit/os/common.json
// and the file of this system, and never another system's. The files are data, so none can load another.
// FOREMAN_OS=macos|linux|windows makes the tests act as that system. Ported to app/crates/kit-core/src/os.rs.
import fs from 'node:fs';
import path from 'node:path';
import { KIT, readJSON, readText, exists } from './common.mjs';

const NAMES = { darwin: 'macos', linux: 'linux', win32: 'windows' };
export const osName = () => process.env.FOREMAN_OS || NAMES[process.platform] || '';
const onPath = (cmd, os) => (process.env.PATH || '').split(path.delimiter).some((d) => exists(path.join(d, os === 'windows' ? `${cmd}.exe` : cmd)));

/** { line, env }: one line of advice for Claude (empty when there is none), and lines for Claude's shell. */
export function osSetup() {
  const os = osName(), own = Object.values(NAMES).includes(os) ? [os] : [];
  const sets = [...own, 'common'].map((n) => readJSON(path.join(KIT, 'os', `${n}.json`), {}));
  const texts = sets.flatMap((s) => s.lines || []).filter((l) => !l.needs || onPath(l.needs, os)).map((l) => l.text);
  return { line: texts.length ? `shell: ${texts.join(' ')}` : '', env: sets.flatMap((s) => s.env || []) };
}
/** Claude Code runs CLAUDE_ENV_FILE before each of its shell commands. Other hooks write there too: only add what is missing. */
export function writeEnv(lines, file = process.env.CLAUDE_ENV_FILE) {
  if (!file || !lines.length) return;
  const text = readText(file), have = text.split('\n'), add = lines.filter((l) => !have.includes(l));
  if (!add.length) return;
  try { fs.appendFileSync(file, `${text && !text.endsWith('\n') ? '\n' : ''}${add.join('\n')}\n`); } catch { /* a setting must never stop the session start */ }
}
