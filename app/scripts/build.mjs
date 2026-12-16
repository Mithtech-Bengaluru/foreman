#!/usr/bin/env node
// Builds the desktop app on this computer (no GitHub Actions). Unsigned; see app/README.md for update signing.
//   node app/scripts/build.mjs [--target <triple>] [--app-only]     macOS or Windows, this computer's toolchain
//   node app/scripts/build.mjs --linux                              Linux x64 .AppImage and .deb in local Docker
// Output: app/target/<triple>/release/bundle, or app/target/linux-out. Nothing is published or uploaded.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchNode, hostTarget } from './fetch-node.mjs';

const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), ROOT = path.join(APP, '..'), TAURI = path.join(APP, 'src-tauri');
const CLI = '@tauri-apps/cli@2.13.1';
const args = process.argv.slice(2);
const val = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const run = (cmd, a, opts = {}) => execFileSync(cmd, a, { stdio: 'inherit', ...opts });

// TonalDepth's published styles (rule E25), taken from the installed package. The app's own pages load them, and the
// bundle hands the same folder to Foreman, so it looks right on a computer without developer tools.
const TD_FILES = ['dist/tokens.resolved.css', 'dist/compat.css', 'dist/components', 'src/behaviour/select/select.mjs'];
function tonaldepth() {
  const pkg = path.join(os.homedir(), '.cache', 'mithtech-kit', 'tonaldepth', 'node_modules', '@mithtech-bengaluru', 'tonaldepth-core');
  const out = path.join(TAURI, 'ui', 'td');
  if (fs.existsSync(pkg)) {
    fs.rmSync(out, { recursive: true, force: true });
    for (const f of TD_FILES) fs.cpSync(path.join(pkg, f), path.join(out, f), { recursive: true });
  } else if (!TD_FILES.every((f) => fs.existsSync(path.join(out, f)))) throw new Error('TonalDepth is not installed; run node kit/scripts/devtools.mjs setup');
}

function linux() {
  const out = path.join(APP, 'target', 'linux-out'), image = 'mithtech-kit-linux-build';
  fs.mkdirSync(out, { recursive: true });
  tonaldepth();
  run('docker', ['build', '--platform', 'linux/amd64', '-t', image, '-f', path.join(APP, 'scripts', 'linux.Dockerfile'), path.join(APP, 'scripts')]);
  run('docker', ['run', '--rm', '--platform', 'linux/amd64',
    '-v', `${ROOT}:/src:ro`, '-v', `${out}:/out`,
    '-v', 'mithtech-kit-cargo:/usr/local/cargo/registry', '-v', 'mithtech-kit-linux-target:/work/app/target', '-v', 'mithtech-kit-tauri-tools:/root/.cache/tauri',
    ...['TAURI_SIGNING_PRIVATE_KEY', 'TAURI_SIGNING_PRIVATE_KEY_PASSWORD', 'MITHTECH_UPDATE_URL', 'TAURI_BUILD_FLAGS'].filter((k) => process.env[k]).flatMap((k) => ['-e', k]),
    image, 'bash', '/src/app/scripts/linux-inner.sh']);
}

async function native() {
  const target = val('--target') || hostTarget();
  await fetchNode(target);
  tonaldepth();
  // signed update files only when the key is in the environment; a plain build needs none
  const extra = process.env.TAURI_SIGNING_PRIVATE_KEY ? ['--config', JSON.stringify({ bundle: { createUpdaterArtifacts: true } })] : [];
  const bundles = args.includes('--app-only') ? (process.platform === 'darwin' ? ['--bundles', 'app'] : ['--no-bundle']) : [];
  const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  run(npx, ['--yes', CLI, 'build', '--target', target, ...bundles, ...extra], { cwd: TAURI, shell: process.platform === 'win32' });
  console.log(`built ${target}: app/target/${target}/release/bundle`);
}

if (args.includes('--linux')) linux(); else await native();
