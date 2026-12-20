// Tests for the report-only audit checks (RA-10, RA-15): check-changed.mjs rules, ste.mjs lessons and patterns,
// rules.mjs retired-id citations. Temp dirs only. Every check must exit 0 on a finding.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { KIT } from '../lib/common.mjs';
import { scanFile, networkIn, speechCalls, auditChecks } from '../scripts/check-changed.mjs';
import { bulletsOf, findings } from '../scripts/ste.mjs';
import { citedRetired } from '../lib/rulesrc.mjs';

export async function checksAuditTests(t, tmp, baseEnv) {
  const T = path.join(tmp, 'checksaudit'); fs.mkdirSync(T, { recursive: true });
  const hit = (file, text) => scanFile(file, text, null).map((x) => x.tool);

  // line rules
  t('F28: frappe.init outside tests is reported, in tests is not', hit('app/x.py', 'frappe.init(site)\n').includes('F28') && hit('app/connect.py', 'frappe.connect()\n').includes('F28') && !hit('app/tests/test_x.py', 'frappe.init(site)\n').length && !hit('app/test_x.py', 'frappe.init(site)\n').length);
  t('F28: only added lines count', scanFile('a.py', 'frappe.init(a)\nok = 1\n', new Set([2])).length === 0);
  t('M10: any type is reported', hit('a.ts', 'let x: any = 1;\n').includes('M10') && hit('a.tsx', 'const y = z as any;\n').includes('M10') && !hit('a.ts', 'const many = 1; // company\n').length && !hit('a.d.ts', 'let x: any;\n').length);
  t('R02: unwrap and todo! outside tests are reported', hit('src/lib.rs', 'let a = b.unwrap();\n').includes('R02') && hit('src/lib.rs', 'todo!("x");\n').includes('R02') && !hit('tests/it.rs', 'a.unwrap();\n').length);
  t('R02: code after #[cfg(test)] is skipped', hit('src/lib.rs', 'fn a() {}\n#[cfg(test)]\nmod t { fn b() { x.unwrap(); } }\n').length === 0);
  t('E25: raw colours and native select are reported, tokens are not', hit('a.css', 'a { color: #fff; }\n').includes('E25') && hit('a.tsx', 'const c = "rgb(1,2,3)";\n').includes('E25') && hit('a.tsx', '<select><option/></select>\n').includes('E25') && !hit('a.css', 'a { color: var(--td-text); }\n').length && !hit('a.css', '.x { margin: 0 }\n').length);
  t('F13: fixtures entry for Custom Field without filters is reported', hit('app/hooks.py', 'fixtures = [{"dt": "Custom Field"}, {"dt": "Property Setter"}]\n').filter((x) => x === 'F13').length === 2);
  t('F13: entry with filters, other doctypes and bare names', !hit('app/hooks.py', 'fixtures = [{"dt": "Custom Field", "filters": [["module", "=", "X"]]}, {"dt": "Role"}]\n').length && hit('app/hooks.py', 'fixtures = ["Custom Field"]\n').includes('F13'));
  t('R01: network crates in a cargo tree', networkIn('core v0.1.0\nreqwest v0.12.1\nserde v1.0.0\n').join() === 'reqwest' && networkIn('core v0.1.0\nserde v1.0.0\nhyper-util v0.1\n').length === 0);
  t('V02: speech tool calls found in a log', speechCalls('{"tool":"mcp__minimax__text_to_audio"}\n{"tool":"Bash"}\n').length === 1 && speechCalls('{"tool":"voice_clone"}\n{"x":"voice_design"}\n').length === 2);

  // a real temp repo: changed files, the guard log and the exit code
  const R = path.join(T, 'repo'), cfg = path.join(T, 'claude'); fs.mkdirSync(path.join(cfg, 'foreman'), { recursive: true });
  const g = (...a) => spawnSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...a], { cwd: R, encoding: 'utf8' });
  fs.mkdirSync(R, { recursive: true }); g('init', '-q', '-b', 'main'); fs.writeFileSync(path.join(R, 'ok.ts'), 'export const a = 1;\n'); g('add', '-A'); g('commit', '-qm', 'x');
  fs.writeFileSync(path.join(R, 'bad.ts'), 'export const b: any = 1;\n'); fs.writeFileSync(path.join(R, 'old.ts'), 'export const c = 2; // as any is fine in a comment? no\n');
  fs.writeFileSync(path.join(cfg, 'foreman', 'guard.jsonl'), '{"tool":"text_to_audio"}\n');
  const r = auditChecks(R, null, { claudeDir: cfg });
  t('auditChecks: finds M10 in a changed file and V02 in the guard log', r.found.some((x) => x.tool === 'M10' && x.where.startsWith('bad.ts:')) && r.found.some((x) => x.tool === 'V02'), JSON.stringify(r.found));
  t('auditChecks: an unchanged file is not scanned', !r.found.some((x) => x.where.startsWith('ok.ts')));
  const run = spawnSync(process.execPath, [path.join(KIT, 'scripts', 'check-changed.mjs')], { cwd: R, encoding: 'utf8', env: { ...baseEnv, CLAUDE_CONFIG_DIR: cfg } });
  t('check-changed: exit code stays 0 on a finding', run.status === 0 && /M10/.test(run.stdout) && /finding/.test(run.stdout), run.stdout + run.stderr);

  // ste.mjs reads lesson and pattern lines
  const lesson = 'Use the first rule that fits and then you should always remember to keep the long sentence going past the allowed twenty five word limit for sure.';
  t('ste: a long lesson line is found', findings([lesson]).length === 1);
  t('ste: numbered pattern steps count as bullets', bulletsOf('# P\nUse when: x.\n\n1. Add a field.\n2. Read it.\n').length === 2);
  const ste = spawnSync(process.execPath, [path.join(KIT, 'scripts', 'ste.mjs')], { encoding: 'utf8' });
  t('ste: default run covers lessons and patterns and exits 0', ste.status === 0 && /kit\/lessons\//.test(ste.stdout) && /patterns\/new-setting\.md/.test(ste.stdout), ste.stderr);

  // rules.mjs --check reports a retired id still cited, and does not fail on it
  t('citedRetired: names the file and id', citedRetired([['kit/x.md', 'see E02 and E99'], ['kit/y.md', 'nothing']], ['E02', 'E05']).join() === 'kit/x.md: E02');
  t('citedRetired: a longer id does not match a shorter one', citedRetired([['f', 'E022']], ['E02']).length === 0);
  const rc = spawnSync(process.execPath, [path.join(KIT, 'scripts', 'rules.mjs'), '--check'], { encoding: 'utf8' });
  t('rules --check: exit 0, no retired id cited in kit/ today', rc.status === 0 && !/retired ids still cited/.test(rc.stderr), rc.stderr);
  // E26: ui-hint prints once per session on a computer-use or Chrome call, never blocks
  const uenv = { ...baseEnv, CLAUDE_CONFIG_DIR: path.join(T, 'uihint') };
  const uh = (tool_name, session_id) => spawnSync(process.execPath, [path.join(KIT, 'hooks', 'ui-hint.mjs')], { input: JSON.stringify({ tool_name, session_id }), env: uenv, encoding: 'utf8' });
  const a = uh('mcp__computer-use__screenshot', 's1'), b = uh('mcp__claude-in-chrome__navigate', 's1');
  t('E26 hint: first computer-use call prints the line, exit 0', a.status === 0 && /E26/.test(a.stdout) && /additionalContext/.test(a.stdout), a.stdout + a.stderr);
  t('E26 hint: second call in the same session is silent', b.status === 0 && b.stdout === '');
  t('E26 hint: a new session prints again; other tools stay silent', /E26/.test(uh('mcp__claude-in-chrome__navigate', 's2').stdout) && uh('Bash', 's3').stdout === '');
  t('E26 hint: bad input fails open', spawnSync(process.execPath, [path.join(KIT, 'hooks', 'ui-hint.mjs')], { input: '{bad', env: uenv, encoding: 'utf8' }).status === 0);
}
