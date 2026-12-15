// Quick checks on changed lines only. They report; they never fail a gate. A tool that is not installed is skipped.
import fs from 'node:fs';
import path from 'node:path';
import { HOME, run, exists, readText } from './common.mjs';
import { changedFiles, addedLines } from './changed.mjs';

export const SEMGREP_RULES = path.join(HOME, '.cache', 'mithtech-kit', 'semgrep-frappe', 'rules');
const json = (s) => { try { return JSON.parse(s); } catch { return null; } };
const missing = (r) => !r.out && !r.err; // the program did not start

// { ref, files, found: [{ tool, where, what }], skipped: [tool] }
export function checkChanged(top, given, { sh = run } = {}) {
  const { ref, base, files } = changedFiles(top, given), added = addedLines(top, base);
  const here = files.filter((f) => exists(path.join(top, f)) && fs.statSync(path.join(top, f)).isFile());
  const isNew = (f, line) => !added.has(f) || added.get(f).has(line);
  const rel = (f) => (path.isAbsolute(f) ? path.relative(fs.realpathSync(top), f) : f).split(path.sep).join('/');
  const found = [], skipped = [], call = (cmd, args) => sh(cmd, args, { cwd: top, maxBuffer: 64 << 20, timeout: 120000 });
  const tool = (name, args, read) => { const r = call(name, args); if (missing(r)) { skipped.push(name); return; } const d = json(r.out); if (!d) { skipped.push(`${name} (no result)`); return; } for (const x of read(d)) found.push({ tool: name, ...x }); };

  // secrets: commits since the base, then the working tree; the value is never printed
  if (here.length) {
    const leak = (d) => d.map((x) => ({ where: `${rel(x.File)}:${x.StartLine}`, what: `possible secret (${x.RuleID}); check it before any push` }));
    const opts = ['git', '--redact', '--no-banner', '--report-format', 'json', '--report-path', '-', '--exit-code', '0', '-l', 'error'];
    tool('gitleaks', [...opts, `--log-opts=${base}..HEAD`, '.'], leak);
    if (!skipped.includes('gitleaks')) { tool('gitleaks', [...opts, '--pre-commit', '.'], leak); tool('gitleaks', [...opts, '--staged', '.'], leak); }
  }
  const py = here.filter((f) => f.endsWith('.py'));
  // the repo's own Ruff settings, else only real errors (syntax, undefined or unused names)
  const own = ['ruff.toml', '.ruff.toml'].some((f) => exists(path.join(top, f))) || /^\[tool\.ruff/m.test(readText(path.join(top, 'pyproject.toml')));
  if (py.length) tool('ruff', ['check', ...(own ? [] : ['--isolated', '--select', 'E9,F']), '--quiet', '--output-format', 'json', '--exit-zero', '--no-cache', ...py], (d) => d.filter((x) => isNew(rel(x.filename), x.location.row)).map((x) => ({ where: `${rel(x.filename)}:${x.location.row}`, what: `${x.code}: ${x.message}` })));
  const frappe = files.length && (exists(path.join(top, path.basename(top), 'hooks.py')) || fs.readdirSync(top).some((d) => exists(path.join(top, d, 'hooks.py'))));
  const fr = here.filter((f) => /\.(py|js)$/.test(f) && !/(^|\/)test_[^/]*\.py$/.test(f));
  if (frappe && fr.length) {
    if (!exists(SEMGREP_RULES)) skipped.push('semgrep (no Frappe rules; run devtools.mjs setup)');
    else tool('semgrep', ['scan', '--metrics=off', '--disable-version-check', '--quiet', '--json', '--config', SEMGREP_RULES, ...fr], (d) => d.results.filter((x) => isNew(rel(x.path), x.start.line)).map((x) => ({ where: `${rel(x.path)}:${x.start.line}`, what: `${x.check_id.split('.').pop()}: ${x.extra.message.replace(/\s+/g, ' ').slice(0, 140)}` })));
  }
  const sql = here.filter((f) => /migrations?\/.*\.sql$/.test(f) && !added.has(f) || /migrations?\/.*up\.sql$/.test(f));
  if (sql.length && /postgres/i.test(['Cargo.toml', 'package.json', 'pyproject.toml'].map((f) => readText(path.join(top, f))).join(''))) tool('squawk', ['--reporter', 'Json', ...sql], (d) => d.map((x) => ({ where: `${rel(x.file)}:${x.line + 1}`, what: `${x.rule_name}: ${x.message}` })));
  const seen = new Set();
  return { ref, files: here, skipped: [...new Set(skipped)], found: found.filter((x) => { const k = `${x.tool}${x.where}${x.what}`; return seen.has(k) ? false : seen.add(k); }) };
}

export function report(r, max = 20) {
  const out = r.found.slice(0, max).map((x) => `- ${x.tool} ${x.where}: ${x.what.slice(0, 200)}`);
  if (r.found.length > max) out.push(`- ... ${r.found.length - max} more`);
  return out;
}
