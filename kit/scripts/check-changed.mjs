#!/usr/bin/env node
// Quick checks on the lines you changed: secrets (gitleaks), Python (Ruff), Frappe rules (Semgrep), PostgreSQL migrations (Squawk).
//   node kit/scripts/check-changed.mjs [--base <ref>]
// It only reports and always exits 0 (2 when it cannot run). gate.mjs runs it after a pass.
import { git } from '../lib/common.mjs';
import { checkChanged, report } from '../lib/checks.mjs';

const i = process.argv.indexOf('--base');
const top = git(process.cwd(), 'rev-parse', '--show-toplevel').out;
if (!top) { console.error('check-changed: not inside a git repo'); process.exit(2); }
try {
  const r = checkChanged(top, i >= 0 ? process.argv[i + 1] : null);
  console.log(`check-changed: ${r.files.length} file(s) since ${r.ref}; ${r.found.length ? `${r.found.length} finding(s)` : 'clean'}${r.skipped.length ? `; skipped: ${r.skipped.join(', ')}` : ''}`);
  for (const l of report(r)) console.log(l);
} catch (e) { console.error(`check-changed: ${e.message}`); process.exit(2); }
