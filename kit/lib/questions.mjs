// What a question to the user is about, from its text. insights.mjs counts the kinds over the transcripts; hooks/ask-hint.mjs
// tells a session when a question looked covered. A heuristic, report only. No question text is stored or returned.
const STAYS = /\bnothing (is|has been|will be|gets) (pushed|published|deployed|released|deleted)\b|\b(no|not|without a?) ?(push|pushed|publish|published|deploy|deployed)\b|\bbefore any push\b/gi;
// always asked (rules E04, E07, E08, E28, E01)
const ASK = /\b(push(es|ed|ing)?|publish\w*|deploy\w*|releas\w+|production|go live|live site|gh pr merge|pull request|delet\w+|drop(s|ped|ping)? (the|a|all|table|column|site|database)\w*|wip(e|es|ed|ing)|restor\w+|migrat\w+|back ?up|money|pay(s|ing|ment\w*|out\w*|able\w*)?|refund\w*|invoic\w*|ledger\w*|pric(e|es|ing)|receivable\w*|permission\w*|roles?|access|credential\w*|passwords?|passcode|secrets?|encrypt\w*|security|dependenc\w+|crate|scope|out of the plan|unmerged|unapproved|not approved)\b|₹|\bRs\.? ?\d/i;
const MERGE = /\bmerg(e|es|ed|ing)\b/i;
const SIGN = /\b(approve|approval|as shown|sign[- ]?off|look right|keep the (new|library) look)\b/i;
const LOOK = /\b(pictures?|screenshots?|screens?|pages?|montages?|before\/after|dialogs?|look|captures?|layout|colou?rs?|visual)\b/i;
// built from library parts, or shown as before and after
const PARTS = /\b(tonaldepth|library parts?|before\/after|before and after)\b/i;
const NEW_LOOK = /\b(wireframes?|mock-?ups?|new (page|screen|flow|design)|redesign\w*|settings?|new fields?|wording|glossary)\b/i;
const SIZE = /\b(over (its|the|a) [^.?]{0,40}(budget|cap|limit)|budget of [\d,.]+ ?(k?b|bytes)|raise the (cap|limit|budget))\b/i;

/** ask: a topic the user always decides. merge, look, small: may be covered by an approval or rule. other: a real choice. */
export function questionKind(q) {
  const s = [q?.header, q?.question, ...(Array.isArray(q?.options) ? q.options.flatMap((o) => [o?.label, o?.description]) : [])].filter((x) => typeof x === 'string').join(' \n ').replace(STAYS, ' ');
  if (ASK.test(s)) return 'ask';
  const head = String(q?.question || ''), labels = (Array.isArray(q?.options) ? q.options : []).map((o) => String(o?.label || ''));
  if (SIZE.test(head)) return 'small';
  if (NEW_LOOK.test(head)) return 'other';
  if (PARTS.test(head) && LOOK.test(head) && (SIGN.test(head) || labels.some((l) => /^(approve|merge|keep)\b/i.test(l)))) return 'look';
  if (MERGE.test(head) && labels.some((l) => /^(yes,? )?merge\b/i.test(l))) return 'merge';
  return 'other';
}
export const COVERED = {
  merge: 'a local merge inside an approved plan needs no new yes (E07, P09): merge, test and report it',
  look: 'a swap to TonalDepth parts needs no approval per screen (U01): show the pictures once, at the end',
  small: 'a choice that is easy to undo is yours (E04): decide, carry on, and list it under "Decided for you"',
};
export const kindsOf = (input) => (Array.isArray(input?.questions) ? input.questions : []).map(questionKind);
