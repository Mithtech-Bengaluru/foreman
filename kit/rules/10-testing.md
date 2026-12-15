# Testing and done
- group: testing
- skill: none

## E06
Run targeted tests as you work and the full gate once before pushing. Add a regression test for every bug fixed. Done means: the gate passes locally, every approved requirement is built and tested with no stub or mock in shipped code, and you have checked the result yourself on the real target (browser, server). Then update the status and record lessons (`node <kit>/scripts/contribute.mjs lesson ...`; saved locally until the user sends them).
- why: "Done" must mean the same thing every time.
- check: git ship

## E26
Before a test that drives or captures the screen, move every monitor to an empty desktop (Mission Control). Never test over open windows. Copy this rule into every GUI-test brief.
- why: A screen test over open windows clicks and captures the wrong things.
