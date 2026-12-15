// Finds rules, preferences and memories that contradict the kit. Report only: the doctor lists them and
// blockers.mjs shows the settings ones. Foreman's Fix (with a preview and an undo) is the one way to change a line.
import path from 'node:path';
import { KIT, CLAUDE_DIR, readJSON, readText } from './common.mjs';
import { loadRules } from './rulesrc.mjs';
import { userFiles } from './inventory.mjs';

const C = readJSON(path.join(KIT, 'conflicts.json'), { rules: [], settings: {} });
// the replacement line is the kit rule itself, read from its one home in kit/rules/
const RULES = Object.fromEntries((() => { try { return loadRules(); } catch { return { groups: [] }; } })().groups.flatMap((g) => g.rules.map((r) => [r.id, r.text])));
const kitLine = (r) => (RULES[r.rule] ? `${r.rule} ${RULES[r.rule]}` : `kit rule ${r.rule}`);
const KIT_START = '<!-- mithtech-kit:start -->', KIT_END = '<!-- mithtech-kit:end -->';

// the files to check come from the inventory's one list; a memory index is never a target
const targets = (cfg) => userFiles(cfg).filter((x) => !x.index);

// Returns the lines that contradict the kit, with the kit line that would replace each. Changes nothing.
export function scanConflicts(cfg) {
  const changes = [];
  for (const { file, scope } of targets(cfg)) {
    const text = readText(file);
    if (!text) continue;
    // never touch the kit's own block in the global CLAUDE.md
    const i = text.indexOf(KIT_START), j = text.indexOf(KIT_END);
    // match prose only: drop the kit block, frontmatter, [[memory links]], code spans and file names
    const outside = clean(i >= 0 && j > i ? text.slice(0, i) + text.slice(j + KIT_END.length) : text);
    const hits = C.rules.filter((r) => r.scopes.includes(scope) && new RegExp(r.re, 'i').test(outside));
    if (!hits.length) continue;
    if (scope === 'memory') {
      changes.push({ file, scope, rule: hits[0].id, old: firstMatch(outside, hits[0]), new: '(report only: review this memory)' });
      continue; // a memory is never deleted by the kit
    }
    let inKit = false;
    for (const l of text.split('\n')) {
      if (l.includes(KIT_START)) inKit = true;
      if (l.includes(KIT_END)) { inKit = false; continue; }
      if (inKit) continue;
      const r = hits.find((h) => new RegExp(h.re, 'i').test(clean(l)));
      if (r) changes.push({ file, scope, rule: r.id, old: l.trim(), new: `[kit] ${kitLine(r)}` });
    }
  }
  // settings: output style that contradicts the kit's communication rules
  const sf = path.join(CLAUDE_DIR, 'settings.json');
  const s = readJSON(sf, {});
  if ((C.settings.outputStyleConflicts || []).includes(s.outputStyle)) {
    changes.push({ file: sf, scope: 'settings', rule: 'output-style', old: `outputStyle: ${s.outputStyle}`, new: '(report only: this output style conflicts with the kit communication rules)' });
  }
  // settings: allow rules that skip a kit "ask" or "deny" (for example `cd * && git push:*`, `npm publish:*`)
  const PC = (C.settings.permissionConflicts || []).map((p) => new RegExp(p, 'i'));
  const kitAllow = new Set(readJSON(path.join(KIT, 'settings.kit.json'), { allow: [] }).allow);
  const bad = (s.permissions?.allow || []).filter((r) => !kitAllow.has(r) && PC.some((p) => p.test(normRule(r))));
  if (bad.length) {
    for (const r of bad) changes.push({ file: sf, scope: 'settings', rule: 'permission-skips-kit', old: r, new: '(report only: this allow rule skips a kit ask)' });
  }
  return changes;
}
// `Bash(cd * && git -C * push:*)` -> `git push`
function normRule(r) {
  const m = String(r).match(/^Bash\((.*)\)$/);
  if (!m) return '';
  return m[1].replace(/(:\*|\s\*)$/, '').replace(/^(cd \S+ && )+/, '').replace(/\bgit -C \S+ /, 'git ').replace(/^(sudo|env) /, '').trim();
}
function clean(t) {
  return t.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/\[\[[^\]]*\]\]/g, '').replace(/`[^`\n]*`/g, '').replace(/\b[\w.-]+-[\w.-]+\.md\b/g, '');
}
function firstMatch(text, r) {
  const l = text.split('\n').find((x) => new RegExp(r.re, 'i').test(x)) || '';
  return l.trim().slice(0, 200);
}

