#!/usr/bin/env node
// Writes the updater manifest (latest.json) from the signed bundles in app/target. It uploads nothing.
//   node app/scripts/latest-json.mjs <base URL of the release files>
// The signed files are copied, under names that differ per platform, into app/target/release-files beside latest.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// updater platform -> the signed file Tauri makes for it
const PLATFORMS = { 'darwin-aarch64': /aarch64-apple-darwin.*\.app\.tar\.gz$/, 'darwin-x86_64': /x86_64-apple-darwin.*\.app\.tar\.gz$/, 'linux-x86_64': /\.AppImage$/, 'windows-x86_64': /-setup\.exe$/ };

/** Both Mac builds are called `Mithtech Kit.app.tar.gz`, so a release file is named by its platform. */
export const releaseName = (version, platform, file) => `Mithtech-Kit_${version}_${platform}${file.match(/(\.app\.tar\.gz|\.AppImage|-setup\.exe)$/)[0]}`;

export function manifest({ version, notes, base, files, read = (f) => fs.readFileSync(f, 'utf8'), now = new Date() }) {
  const platforms = {}, copies = [];
  for (const [name, pattern] of Object.entries(PLATFORMS)) {
    const file = files.find((f) => pattern.test(f.split(path.sep).join('/')) && files.includes(`${f}.sig`));
    if (!file) continue;
    const as = releaseName(version, name, file);
    platforms[name] = { signature: read(`${file}.sig`).trim(), url: `${base.replace(/\/+$/, '')}/${as}` };
    copies.push([file, as]);
  }
  return { latest: { version, notes, pub_date: now.toISOString(), platforms }, copies };
}

/** The newest section of the changelog: what the update window shows. */
export const changes = (log) => (log.split(/^## /m)[1] || '').split('\n').slice(1).join('\n').trim().slice(0, 4000);

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [base] = process.argv.slice(2);
  if (!base?.startsWith('https://')) { console.error('usage: node app/scripts/latest-json.mjs <https base URL>'); process.exit(2); }
  const target = path.join(APP, 'target');
  const files = fs.readdirSync(target, { recursive: true }).map((f) => path.join(target, f)).filter((f) => /(bundle|linux-out)/.test(f) && !f.includes('release-files'));
  const version = JSON.parse(fs.readFileSync(path.join(APP, 'src-tauri', 'tauri.conf.json'), 'utf8')).version;
  const { latest, copies } = manifest({ version, notes: changes(fs.readFileSync(path.join(APP, '..', 'CHANGELOG.md'), 'utf8')), base, files });
  if (!copies.length) { console.error('no signed bundles found; build with TAURI_SIGNING_PRIVATE_KEY set'); process.exit(1); }
  const out = path.join(target, 'release-files');
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out);
  for (const [from, as] of copies) fs.copyFileSync(from, path.join(out, as));
  fs.writeFileSync(path.join(out, 'latest.json'), `${JSON.stringify(latest, null, 2)}\n`);
  console.log(`${out}: latest.json ${version} and ${copies.length} signed file(s) for ${Object.keys(latest.platforms).join(', ')}`);
}
