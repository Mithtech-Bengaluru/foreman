#!/usr/bin/env node
// Builds the desktop app on this computer (no GitHub Actions). Unsigned; see app/README.md for update signing.
//   node app/scripts/build.mjs [--target <triple>] [--app-only]     macOS or Windows, this computer's toolchain
//   node app/scripts/build.mjs --hook-only [--target <triple>]     only foreman-hook, into src-tauri/binaries (tauri build
//                                                              runs this first; needed once before cargo builds the app)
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
// arguments after `--` go to the Tauri CLI
const all = process.argv.slice(2), dash = all.indexOf('--');
const args = dash < 0 ? all : all.slice(0, dash), pass = dash < 0 ? [] : all.slice(dash + 1);
const val = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
// A compiler cache (sccache) does not see that the app's config is compiled into it, and hands back a binary with an
// old version or update key. Release builds run without one.
const run = (cmd, a, opts = {}) => execFileSync(cmd, a, { stdio: 'inherit', env: { ...process.env, RUSTC_WRAPPER: '', CARGO_BUILD_RUSTC_WRAPPER: '' }, ...opts });

// TonalDepth's published styles (rule E25), taken from the installed package. The app's own pages load them, and the
// bundle hands the same folder to Foreman, so it looks right on a computer without developer tools.
const TD_FILES = ['dist/tokens.resolved.css', 'dist/compat.css', 'dist/components', 'src/behaviour/select/select.mjs'];
function tonaldepth() {
  // ~/.cache/mithtech-kit: a computer that has not moved to the new names yet
  const pkg = ['foreman', 'mithtech-kit'].map((n) => path.join(os.homedir(), '.cache', n, 'tonaldepth', 'node_modules', '@mithtech-bengaluru', 'tonaldepth-core')).find((d) => fs.existsSync(d));
  const out = path.join(TAURI, 'ui', 'td');
  if (pkg) {
    fs.rmSync(out, { recursive: true, force: true });
    for (const f of TD_FILES) fs.cpSync(path.join(pkg, f), path.join(out, f), { recursive: true });
  } else if (!TD_FILES.every((f) => fs.existsSync(path.join(out, f)))) throw new Error('TonalDepth is not installed; run node kit/scripts/devtools.mjs setup');
}

// The hooks as one binary (ADR-003), shipped beside the app like its Node.
function hookBinary(target) {
  const exe = target.includes('windows') ? '.exe' : '';
  run('cargo', ['build', '--release', '-p', 'hook', '--target', target, '--manifest-path', path.join(APP, 'Cargo.toml'), '--target-dir', path.join(APP, 'target')]);
  fs.mkdirSync(path.join(TAURI, 'binaries'), { recursive: true });
  fs.copyFileSync(path.join(APP, 'target', target, 'release', `foreman-hook${exe}`), path.join(TAURI, 'binaries', `foreman-hook-${target}${exe}`));
}

function linux() {
  const out = path.join(APP, 'target', 'linux-out'), image = 'foreman-linux-build';
  fs.mkdirSync(out, { recursive: true });
  tonaldepth();
  run('docker', ['build', '--platform', 'linux/amd64', '-t', image, '-f', path.join(APP, 'scripts', 'linux.Dockerfile'), path.join(APP, 'scripts')]);
  run('docker', ['run', '--rm', '--platform', 'linux/amd64',
    '-v', `${ROOT}:/src:ro`, '-v', `${out}:/out`,
    '-v', 'foreman-cargo:/usr/local/cargo/registry', '-v', 'foreman-linux-target:/work/app/target', '-v', 'foreman-tauri-tools:/root/.cache/tauri',
    ...['TAURI_SIGNING_PRIVATE_KEY', 'TAURI_SIGNING_PRIVATE_KEY_PASSWORD', 'FOREMAN_UPDATE_URL', 'TAURI_BUILD_FLAGS'].filter((k) => process.env[k]).flatMap((k) => ['-e', k]),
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
  run(npx, ['--yes', CLI, 'build', '--target', target, ...bundles, ...extra, ...pass], { cwd: TAURI, shell: process.platform === 'win32' });
  console.log(`built ${target}: app/target/${target}/release/bundle`);
}

if (args.includes('--hook-only')) hookBinary(val('--target') || process.env.TAURI_ENV_TARGET_TRIPLE || hostTarget());
else if (args.includes('--linux')) linux();
else await native();
