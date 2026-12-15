#!/usr/bin/env node
// Fast type check with TypeScript 7, for quick feedback while you work. The repo's own `typecheck` script stays the judge.
//   node kit/scripts/typecheck.mjs [tsconfig or folder]     default: the nearest tsconfig.json
// Exit 0 clean, 1 type errors, 2 cannot run. It writes no files.
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { HOME, exists, readJSON, KIT, IS_WIN } from '../lib/common.mjs';

const bin = path.join(HOME, '.cache', 'mithtech-kit', 'ts7', 'node_modules', '.bin', IS_WIN ? 'tsc.cmd' : 'tsc');
if (!exists(bin)) { console.error(`typecheck: TypeScript 7 is missing; run node ${KIT}/scripts/devtools.mjs setup`); process.exit(2); }
let p = path.resolve(process.argv[2] || '.');
if (!/\.json$/.test(p)) for (let d = p; ; d = path.dirname(d)) { if (exists(path.join(d, 'tsconfig.json'))) { p = path.join(d, 'tsconfig.json'); break; } if (path.dirname(d) === d) { console.error('typecheck: no tsconfig.json here or above'); process.exit(2); } }
const t0 = Date.now(), r = spawnSync(bin, ['--noEmit', '--pretty', 'false', '-p', p], { encoding: 'utf8', shell: IS_WIN, maxBuffer: 64 << 20 });
const out = (r.stdout || '') + (r.stderr || ''), errs = out.split('\n').filter((l) => /error TS\d+/.test(l)), secs = ((Date.now() - t0) / 1000).toFixed(1);
console.log(`typecheck: ${r.status === 0 ? 'clean' : `${errs.length} error(s)`}, ${secs} s (TypeScript ${readJSON(path.join(KIT, 'devtools.json')).typescript7})`);
if (r.status !== 0) console.log((errs.length ? errs.slice(0, 30) : out.trim().split('\n').slice(0, 10)).join('\n'));
process.exit(r.status === 0 ? 0 : 1);
