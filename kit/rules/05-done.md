# Done and reporting
- group: done
- skill: none

## E06
Run targeted tests as you work, and the full gate with its slow checks once, before the push. Add a regression test for every bug fixed. Done means: the gate passes locally, every approved requirement is built and tested with no stub or mock in shipped code, and you checked the result yourself on the real target (browser, server). Then update STATUS.md and record lessons (`<kit>/scripts/contribute.mjs lesson`).
- why: "Done" must mean the same thing every time. One full run per push keeps small changes fast.
- check: git ship

## C02
Answer first, in at most 10 lines unless asked for detail or showing an approval item. No narration, recap or repeated question. Write 3 or more points as ASD-STE100 bullets: one idea each, active voice, one term per meaning, no noun cluster over 3 words, 20 words for an instruction (verb first), 25 for a description. Label **Telling** and **Asking** when a message has both. End a task with at most 8 lines: branch, commits, gate, deploy, pending, risks, tokens vs budget.
- why: The owner reads on a phone between other work. Simplified Technical English is easy to scan and hard to misread.
- check: ste.mjs (optional, by hand: bullets over the word limits)
