// Small runner: node kit/tests/guard-audit-run.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { KIT } from '../lib/common.mjs';
import { makeTmp } from './tmp.mjs';
import { guardAuditTests } from './guard-audit.mjs';
const tmp = makeTmp(), cfg = path.join(tmp, 'claude'); fs.mkdirSync(cfg);
const env = { ...process.env, CLAUDE_CONFIG_DIR: cfg, FOREMAN_NO_BACKGROUND: '1' };
const hook = (file, input) => { const r = spawnSync(process.execPath, [path.join(KIT, 'hooks', file)], { input: JSON.stringify(input), env, encoding: 'utf8' }); return { code: r.status, out: r.stdout, err: r.stderr }; };
const res = []; guardAuditTests((name, ok, d = '') => res.push({ name, ok, d }), tmp, hook);
for (const r of res) console.log(r.ok ? 'ok  ' : 'FAIL', r.name, r.ok ? '' : r.d);
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(res.every((r) => r.ok) ? 0 : 1);
