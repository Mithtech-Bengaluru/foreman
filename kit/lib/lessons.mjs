// A proposal for each kit lesson: become a check, become a path rule, retire, or keep. From the lesson's words and
// from how often sessions looked it up (the usage index). The owner decides in Foreman; nothing changes by itself.
import { loadRules } from './rulesrc.mjs';

// file kinds a lesson can be tied to, and the path rule glob for each
const FILES = [
  [/doctype json|doctype\b.*\.json|\.json\b.*doctype|in_list_view|fieldtype|DocType/i, '**/doctype/**/*.json'],
  [/hooks\.py\b/i, '**/hooks.py'], [/patches\.txt\b|\bpatch(es)?\b.*idempot/i, '**/patches.txt'],
  [/\bfixtures?\b/i, '**/fixtures/*.json'], [/\.tsx\b|\bReact\b|\bcomponent\b/i, '**/*.tsx'], [/\bCargo\.toml\b/i, '**/Cargo.toml'],
  [/\bmigrations?\b.*\.ts\b|medusa .*migration/i, '**/migrations/*.ts'], [/\bprint format\b/i, '**/print_format/**'],
];
// words that a script can look for in changed lines
const CHECKABLE = /`[^`]{3,60}`/;
const RULE_WORDS = /\b(never|always|do not|don't|must|instead of)\b/i;

export function proposals(used = {}, { since = null, days = 60, rules = loadRules() } = {}) {
  const covered = since ? (Date.now() - Date.parse(since)) / 864e5 : 0;
  return rules.lessons.map((l) => {
    const n = used[l.id] || 0, file = FILES.find(([re]) => re.test(l.text));
    let kind = 'Keep', why = n ? `Looked up ${n} times` : 'Not looked up yet';
    if (n === 0 && covered >= days) { kind = 'Retire'; why = `Not looked up in ${days} days`; }
    else if (file) { kind = 'Path rule'; why = `Load it when Claude touches ${file[1]}`; }
    else if (CHECKABLE.test(l.text) && RULE_WORDS.test(l.text)) { kind = 'Check'; why = 'A script can look for this in changed lines (check-changed.mjs)'; }
    return { id: l.id, stack: l.stack, text: l.text, uses: n, kind, why, glob: file ? file[1] : '' };
  });
}
