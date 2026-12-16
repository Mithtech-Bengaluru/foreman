// Moves an install made under the old name (the Mithtech kit, up to 2.x) to Foreman. install.mjs runs it on
// every install, update and uninstall; on a computer without the old names it does nothing. Originals are
// copied to ~/.claude/foreman-old/<time> first. Also the way back, for a rollback to a 2.x release.
import fs from 'node:fs';
import path from 'node:path';
import { CLAUDE_DIR, HOME, exists, readJSON, writeJSON, readText, backup } from './common.mjs';

export const OLD_MKT = 'mithtech-kit', OLD_PLUGIN = 'mithtech@mithtech-kit';
const FILES = [['mithtech-kit.local.json', 'foreman.local.json'], ['mithtech-kit.state.json', 'foreman.state.json'], ['mithtech-kit.manifest.json', 'foreman.manifest.json'], ['mithtech-kit-conflicts.log', 'foreman-conflicts.log'], ['mithtech-skills.local.json', 'foreman-skills.local.json'], ['mithtech-kit', 'foreman']];
const at = (n) => path.join(CLAUDE_DIR, n);

// Move from -> to. When both exist, the new one wins and only what it lacks is taken from the old one.
function move(from, to) {
  if (!exists(to)) {
    fs.mkdirSync(path.dirname(to), { recursive: true });
    try { fs.renameSync(from, to); return; } catch { /* in use or another drive: copy */ }
  }
  if (fs.statSync(from).isDirectory()) fs.cpSync(from, to, { recursive: true, force: false });
  else if (!exists(to)) fs.copyFileSync(from, to);
  fs.rmSync(from, { recursive: true, force: true });
}

const stamp = () => new Date().toISOString().replace(/\D/g, '').replace(/^(\d{8})(\d{6}).*/, '$1-$2');

export function migrate({ dry = false, claude }) {
  const md = at('CLAUDE.md'), settings = at('settings.json');
  const files = FILES.filter(([o]) => exists(at(o)));
  const oldCopies = exists(at('mithtech-kit-old'));
  const skillsCache = exists(at('mithtech-skills-cache'));
  const cache = path.join(HOME, '.cache', 'mithtech-kit'), hasCache = exists(cache);
  const s = readJSON(settings, {});
  const plugin = !!readJSON(at('plugins/installed_plugins.json'), {}).plugins?.[OLD_PLUGIN];
  const market = !!readJSON(at('plugins/known_marketplaces.json'), {})[OLD_MKT];
  const inSettings = s.enabledPlugins?.[OLD_PLUGIN] !== undefined || !!s.extraKnownMarketplaces?.[OLD_MKT];
  const block = readText(md).includes('<!-- mithtech-kit:start -->');
  const what = [];
  if (files.length || oldCopies) what.push(`${files.length + (oldCopies ? 1 : 0)} file(s) and folder(s)`);
  if (plugin || market || inSettings) what.push('the old plugin');
  if (block) what.push('the block in CLAUDE.md');
  if (!what.length && !skillsCache && !hasCache) return [];
  if (dry) return [`rename to Foreman: would move ${what.join(', ') || 'old caches'}`];

  if (oldCopies) move(at('mithtech-kit-old'), at('foreman-old'));
  if (what.length) {
    const keep = path.join(at('foreman-old'), stamp());
    fs.mkdirSync(keep, { recursive: true });
    for (const n of ['CLAUDE.md', 'settings.json', ...files.map(([o]) => o)]) if (exists(at(n))) fs.cpSync(at(n), path.join(keep, n), { recursive: true });
  }
  for (const [o, n] of files) move(at(o), at(n));
  if (skillsCache) move(at('mithtech-skills-cache'), at('foreman-skills-cache'));
  if (hasCache) move(cache, path.join(HOME, '.cache', 'foreman'));

  if (plugin) claude('plugin', 'uninstall', OLD_PLUGIN, '--scope', 'user', '-y');
  if (market) claude('plugin', 'marketplace', 'remove', OLD_MKT);
  // no claude command (or it failed): drop the entries, or every later run would find the old plugin again
  for (const [f, key, holder] of [['plugins/installed_plugins.json', OLD_PLUGIN, 'plugins'], ['plugins/known_marketplaces.json', OLD_MKT]]) {
    const data = readJSON(at(f), {}), list = holder ? data[holder] : data;
    if (list?.[key] !== undefined) { backup(at(f)); delete list[key]; writeJSON(at(f), data); }
  }
  const now = readJSON(settings, {}); // the plugin commands write this file too
  if (now.enabledPlugins?.[OLD_PLUGIN] !== undefined || now.extraKnownMarketplaces?.[OLD_MKT]) {
    backup(settings);
    delete now.enabledPlugins?.[OLD_PLUGIN];
    delete now.extraKnownMarketplaces?.[OLD_MKT];
    writeJSON(settings, now);
  }
  if (block) {
    const cur = readText(md);
    fs.writeFileSync(md, cur.includes('<!-- foreman:start -->')
      ? cur.replace(/<!-- mithtech-kit:start -->[\s\S]*?<!-- mithtech-kit:end -->\n?/g, '')
      : cur.replace(/<!-- mithtech-kit:(start|end) -->/g, '<!-- foreman:$1 -->'));
  }
  return what.length ? [`renamed to Foreman: moved ${what.join(', ')}; originals are in ${at('foreman-old')}`] : [];
}

// Before a rollback to a 2.x release: give that installer the settings under the names it reads.
export function unmigrate({ claude }) {
  for (const [o, n] of FILES) if (exists(at(n))) fs.cpSync(at(n), at(o), { recursive: true });
  const md = at('CLAUDE.md'), cur = readText(md);
  if (cur.includes('<!-- foreman:start -->')) { backup(md); fs.writeFileSync(md, cur.replace(/<!-- foreman:(start|end) -->/g, '<!-- mithtech-kit:$1 -->')); }
  claude('plugin', 'uninstall', 'foreman@foreman', '--scope', 'user', '-y');
  claude('plugin', 'marketplace', 'remove', 'foreman');
}
