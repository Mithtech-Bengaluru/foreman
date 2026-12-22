# Done and reporting
- group: done
- skill: none
- purpose: When work counts as finished and how Claude reports it.

## E06
Choose the test level in `<kit>/templates/test-levels.md`: proven, unchanged work gets connection tests only; money, permissions, data and shared contracts always get the module's full suite. Run quick affected tests as you work (`<kit>/scripts/test-changed.mjs`), and a run over one minute once, when the change is complete. After a gate step fails, fix it and rerun only that step. Run the full gate once, on the final commit, before the push. Record the result in the PR or commit. Add a regression test for every bug fixed. Done means: the gate passes, you built and tested every approved requirement, no stub or mock ships. Check the real target. After a bug fix or an M or L task, update STATUS.md and record real lessons.
- title: Finish means tested and checked
- why: "Done" must mean the same thing every time. Measured 2026-12-22: 4% of test runs took over 5 minutes and used half of all test time, so slow runs wait until the change is complete.
- check: git ship

## E37
Answer first, in at most 10 lines unless asked for detail or approving. Show diffs, not full files. Write 3 or more points as ASD-STE100 bullets: one idea, active voice, one term per meaning. Use at most 20 words per instruction, 25 per description. Label every message over one line: Done (with proof), Open (with owner), For you (numbered steps), CAUTION (risk), NOTE. CAUTION covers data, code, production or money. Ask open questions together, each with 2 to 4 options and results, recommended first. Continue other work. End a task in at most 8 lines.
- title: Answer first, short and labelled
- why: The owner reads on a phone. Fixed labels show the owner what is done, open or needed. For you steps give the exact place or command. The end-of-task report uses them too: branch, commits, gate and deploy under Done; risks under CAUTION; tokens under NOTE.
