#!/usr/bin/env node
// Downloads the pinned Node the app ships as its sidecar (ADR-002), checks its SHA-256 and puts it where Tauri's
// externalBin expects it: src-tauri/binaries/mithtech-node-<target triple>.
//   node app/scripts/fetch-node.mjs [--target <triple>]
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const NODE_VERSION = '22.24.0';
// from https://nodejs.org/dist/v22.24.0/SHASUMS256.txt
export const TARGETS = {
  'aarch64-apple-darwin': ['darwin-arm64.tar.gz', 'bin/node', '3c50870c74752340f1413be9b5005f1b1d71dbbe8e1a890a9425568614a75b5b'],
  'x86_64-apple-darwin': ['darwin-x64.tar.gz', 'bin/node', 'c31d8e8e0312aa534472f9bbc08745cc00df11ec32038a29a52c34a486478741'],
  'x86_64-unknown-linux-gnu': ['linux-x64.tar.gz', 'bin/node', '041b90ba23e6cdf953295aa9eb437e4eba1e161eb492d52b63c1860ae428a463'],
  'x86_64-pc-windows-msvc': ['win-x64.zip', 'node.exe', '4263b6f719b291ceec663d4416100e745429f3981e76eb97d362409e635e3366'],
};
export const hostTarget = (platform = process.platform, arch = process.arch) => ({ 'darwin-arm64': 'aarch64-apple-darwin', 'darwin-x64': 'x86_64-apple-darwin', 'linux-x64': 'x86_64-unknown-linux-gnu', 'win32-x64': 'x86_64-pc-windows-msvc' })[`${platform}-${arch}`] || null;
const BIN = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src-tauri', 'binaries');

export async function fetchNode(target) {
  const spec = TARGETS[target];
  if (!spec) throw new Error(`no pinned Node for ${target}; targets: ${Object.keys(TARGETS).join(', ')}`);
  const [suffix, member, sha] = spec, name = `node-v${NODE_VERSION}-${suffix}`;
  const out = path.join(BIN, `mithtech-node-${target}${target.includes('windows') ? '.exe' : ''}`), stamp = `${out}.version`;
  if (fs.existsSync(out) && fs.existsSync(stamp) && fs.readFileSync(stamp, 'utf8') === sha) return out;
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'mithtech-node-'));
  try {
    console.log(`downloading https://nodejs.org/dist/v${NODE_VERSION}/${name}`);
    const res = await fetch(`https://nodejs.org/dist/v${NODE_VERSION}/${name}`);
    if (!res.ok) throw new Error(`download failed: HTTP ${res.status}`);
    const data = Buffer.from(await res.arrayBuffer()), got = createHash('sha256').update(data).digest('hex');
    if (got !== sha) throw new Error(`SHA-256 of ${name} is ${got}, expected ${sha}`);
    fs.writeFileSync(path.join(work, name), data);
    // tar reads tar.gz everywhere and zip on macOS and Windows
    execFileSync('tar', ['-xf', path.join(work, name), '-C', work]);
    fs.mkdirSync(BIN, { recursive: true });
    fs.copyFileSync(path.join(work, name.replace(/\.(tar\.gz|zip)$/, ''), member), out);
    fs.chmodSync(out, 0o755);
    fs.writeFileSync(stamp, sha);
    return out;
  } finally { fs.rmSync(work, { recursive: true, force: true }); }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--target');
  console.log(await fetchNode(i > 0 ? process.argv[i + 1] : hostTarget()));
}
