#!/usr/bin/env node
// Tests kit/scripts/ste-score.mjs (R-15): pass, fail and skip cases for each check.
//   node kit/tests/ste.test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { scoreMarkdown, scoreJson, checkUnit, splitSentences } from '../scripts/ste-score.mjs';

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'ste-score.mjs');
const results = [];
const t = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail });
const has = (r, check) => r.reasons.some((x) => x.check === check);

// words: instruction <= 20, description <= 25
const w = (n) => Array(n).fill('word').join(' ');
t('words: instruction of 20 passes', checkUnit(`Run ${w(19)}.`).pass);
t('words: instruction of 21 fails', has(checkUnit(`Run ${w(20)}.`), 'words'));
t('words: description of 25 passes', checkUnit(`The tool has ${w(22)}.`).pass);
t('words: description of 26 fails', has(checkUnit(`The tool has ${w(23)}.`), 'words'));
t('words: skipped code does not count', scoreMarkdown(`- Run \`${w(40)}\` now.\n`).score === 100);

// passive
t('passive: regular participle fails', has(checkUnit('The file is copied by the hook.'), 'passive'));
t('passive: irregular participle fails', has(checkUnit('The report was written last week.'), 'passive'));
t('passive: adverb between fails', has(checkUnit('The rule is never changed.'), 'passive'));
t('passive: active voice passes', checkUnit('The hook copies the file.').pass);
t('passive: "need" is not a participle', !has(checkUnit('The task is a need for speed.'), 'passive'));

// verb start for instruction bullets
t('verb: bullet with verb passes', scoreMarkdown('- Run the gate.\n').score === 100);
t('verb: bullet with modal and noun start fails', has(scoreMarkdown('- The user must run the gate.\n').failed[0], 'verb'));
t('verb: description bullet needs no verb', scoreMarkdown('- The gate is a script.\n').score === 100);
t('verb: plain sentence is not verb-checked', scoreMarkdown('The user must run the gate.\n').score === 100);
t('verb: starter word passes', scoreMarkdown('- Never push without a yes.\n').score === 100);
t('verb: numbered bullet is checked', scoreMarkdown('1. The user should wait.\n').score === 0);

// unapproved and vague words
t('word: unapproved fails with replacement', checkUnit('Utilize the tool.').reasons.some((x) => x.msg.includes('use')));
t('word: unapproved phrase fails', has(checkUnit('Run it in order to test.'), 'word'));
t('word: vague word fails', has(checkUnit('Run various checks.'), 'word'));
t('word: approved text passes', checkUnit('Use the tool.').pass);
t('word: substring is not a match', checkUnit('Run the thingamajig.').pass);

// skip rules
const skipDoc = [
  '---',
  'title: Utilize various things etc.',
  '---',
  '# Utilize various things',
  '```',
  'Utilize various things that were done.',
  '```',
  '| Utilize | various things |',
  '| --- | --- |',
  '- Use `utilize` and https://example.com/utilize-various.',
  '- Read kit/scripts/utilize-various.mjs and ./a/b.',
  '<!-- Utilize various things. -->',
  '',
].join('\n');
const skipped = scoreMarkdown(skipDoc);
t('skip: front matter, headings, code, table, URL, path, comment', skipped.total === 2 && skipped.score === 100, JSON.stringify(skipped.failed));
t('skip: opt-out line skips the file', scoreMarkdown('<!-- ste: off -->\nUtilize various things.\n').skipped);
t('skip: opt-out gives 100', scoreMarkdown('<!-- ste: off -->\nUtilize various things.\n').score === 100);

// splitting and labels
t('split: semicolon makes two units', splitSentences('Read the file; run the gate.').length === 2);
t('split: e.g. does not split', splitSentences('Use a tool, e.g. the gate. Run it.').length === 2);
t('label: leading rule id and label are removed', scoreMarkdown('- E17 Read the file.\n- **Telling:** Run the gate.\n').score === 100);
t('wrap: continuation lines join their bullet', scoreMarkdown('- Run the\n  gate now.\n').total === 1);

// score
const mixed = scoreMarkdown('- Run the gate.\n- Utilize the tool.\n- Read the file.\n- The file is copied.\n');
t('score: percent of passed units', mixed.score === 50 && mixed.passed === 2 && mixed.total === 4);
t('score: empty text scores 100', scoreMarkdown('# Only a heading\n').score === 100);

// JSON
const json = JSON.stringify({ _doc: 'Utilize various things.', groups: [{ rules: [
  { id: 'X01', text: 'Run the gate.', why: 'The gate stops bad work.', check: 'gate' },
  { id: 'X02', text: 'Utilize the tool.', why: 'It is copied.', check: 'hook' },
] }] });
const j = scoreJson(json);
t('json: scores text, why and check only', j.total === 6 && j.passed === 4, JSON.stringify(j));
t('json: failed unit names the rule id', j.failed[0].line === 'X02.text');
t('json: _ste off skips', scoreJson('{"_ste":"off","rules":[{"text":"Utilize it."}]}').skipped);

// CLI
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ste-test-'));
const good = path.join(tmp, 'good.md');
const bad = path.join(tmp, 'bad.md');
fs.writeFileSync(good, '- Run the gate.\n- Read the file.\n');
fs.writeFileSync(bad, '- Utilize the tool.\n- The file is copied.\n- Run the gate.\n');
const cli = (...a) => spawnSync(process.execPath, [SCRIPT, ...a], { encoding: 'utf8' });
t('cli: good file exits 0', cli(good).status === 0);
t('cli: under --min exits 1', cli(bad, '--min', '80').status === 1);
t('cli: --min 0 exits 0', cli(bad, '--min', '0').status === 0);
t('cli: prints score and reason', /33\.3%/.test(cli(bad).stdout) && /unapproved word "utilize"/.test(cli(bad).stdout));
t('cli: --json is valid JSON', Array.isArray(JSON.parse(cli(bad, '--json').stdout)));
t('cli: --explain names the check', /\[passive\]/.test(cli(bad, '--explain').stdout));
t('cli: glob expands', (cli(path.join(tmp, '*.md'), '--min', '0').stdout.match(/%/g) || []).length === 2);
t('cli: no args exits 2', cli().status === 2);
fs.rmSync(tmp, { recursive: true, force: true });

const failed = results.filter((r) => !r.ok);
for (const r of results) if (!r.ok || process.argv.includes('--verbose')) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name}${r.detail && !r.ok ? ' :: ' + r.detail : ''}`);
console.log(`${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
