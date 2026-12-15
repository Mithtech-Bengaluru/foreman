# Lessons: Next.js and JS sites
- stack: nextjs

## NG01
Read every statement that Payload migrate:create generates. Strip changes outside your collections, and list that drift in the PR.
- source: inbox
- added: 2026-11-17

## NG02
Start Web Workers inline from a blob URL at module load, before long synchronous work. Allow blob: workers in the CSP. Chrome starts a URL worker only on a free main-thread task.
- source: inbox
- added: 2026-11-17

## NG03
Add a silence watchdog to WebRTC guests (about 12 s without host messages). A crashed host leaves the data channel open, and close never fires.
- source: inbox
- added: 2026-11-17

## NG04
Build production in a checkout with its own dependencies and env, or use the release image build as the check. Worktree builds fail on symlinked node_modules and blocked env files.
- source: inbox
- added: 2026-11-17

## NG05
Compose TonalDepth pages without a bare main element, and write actions as buttons. Compat styles hit a bare main, and link colour beats component classes.
- source: inbox
- added: 2026-11-17

## NG06
Check layouts at the real inner width; the browser pane can be narrower than requested. Test a minimum width per main area, and set the theme per check. Confirm that the pane is visible; a hidden pane freezes animations.
- source: inbox
- added: 2026-11-17

## NG07
Read the Meta Embedded Signup phone and account IDs from the popup message event. Request contacts and history sync right after onboarding; that window closes after 24 hours.
- source: inbox
- added: 2026-11-17

## NG08
Attach Playwright to an Android WebView through its Android device API, not plain CDP. Clear colour-scheme emulation before theme checks.
- source: inbox
- added: 2026-11-17

## NG09
Fix design-system faults in core as tokens, publish a new version, then remove the local patch from the consumer. A design fault found in one consumer (a pale dark field border) was first patched locally, so every other consumer kept the fault.
- source: tonaldepth
- added: 2026-11-21

## NG10
Place a zero-specificity reset for controls inside a field wrap after the global ring rule, and pin it with a contract test. Fields showed two focus rings: the wrap ring on focus-within plus the global focus-visible ring on the bare input.
- source: tonaldepth
- added: 2026-11-21

## NG11
Build consumers only from the published packages at an exact version, and vendor a snapshot only with a version file and checksums. Consumers and mockups that copied TonalDepth CSS or read files from a checkout drifted from the published packages.
- source: tonaldepth
- added: 2026-11-21

## NG12
Give every state of a shadow ladder the same layer order and count, and fill unused slots with zero-alpha layers, never none. Shadow tokens with different layer counts snap instead of animating between rest, hover and press.
- source: tonaldepth
- added: 2026-11-21

## NG13
Keep a design-system repo to the system and its changelog, and keep program and consumer state outside it. The design-system repo collected consumer audits, briefs and prompts that named other projects.
- source: tonaldepth
- added: 2026-11-21

## NG14
Put the webkit-prefixed backdrop-filter first in every component stylesheet. Lightningcss in a Vite build drops an unprefixed backdrop-filter that comes before its webkit twin, so blurred scrims render flat.
- source: tonaldepth
- added: 2026-11-24

## NG15
Delete .next/types and .next/dev/types before the typecheck that follows a merge which removes routes. After a unit deletes routes, tsc fails on stale .next/types and .next/dev/types that still import the removed pages.
- source: Mithtech-payload
- added: 2026-11-24

## NG16
When remapping content ids, compare step counts and labels per page and show a screenshot before merging. Swapping a short demo for a longer one broke a layout sized for few steps and put a journey under the wrong label.
- source: Mithtech-payload
- added: 2026-11-24

## NG17
When a form moves, close its old API route (410) and grep for callers first. Bots kept posting to a form API route after its page moved to another backend.
- source: Mithtech-payload
- added: 2026-11-25

## NG18
Time key gaps by the key event timestamp and drop a split burst. Check every flaky-test fix for a product cause. A flaky scanner test hid a real bug: gaps timed at handler time split fast scans on a busy app and rang up the wrong item.
- source: merqPOS
- added: 2026-11-25

## NG19
Opt React-owned rows out of the script. Load each phone screen many times and count page errors. A script that moves overflowing rows before React hydrates breaks hydration, only on phones and only on some loads.
- source: web-app
- added: 2026-11-25

## NG20
Allow that single URL value in the wording guard with a comment, and test the link's parameters against an allow-list. LinkedIn's add-to-profile link needs a fixed task code that contains a banned word, so the wording guard flagged it and the unit split the string to dodge it.
- source: Mithtech-payload
- added: 2026-11-26

## NG21
After a dependency upgrade, delete the Next build folder and build with content in the database before reporting a pass. A passing Next build can hide broken pages: cached empty database results from an earlier build skip their prerender.
- source: Mithtech-payload
- added: 2026-11-28

## NG22
Set test.execArgv --no-experimental-webstorage and test.server.deps.inline for @mithtech-bengaluru. Vitest on Node 26 shadows jsdom localStorage and fails TonalDepth extensionless ESM imports.
- source: Holisto-IEP
- added: 2026-12-05

## NG23
Add td-root to the body class and use the filled variant for the one primary action per page. TonalDepth styles text and links only under a td-root ancestor, and its papaya button is the filled variant, not primary.
- source: Holisto-IEP
- added: 2026-12-05

## NG24
Build type-coloured pills from the core badge plus the soft and soft-text tokens, and check colours on the built page, not in the component. On mith.tech the TonalDepth React Badge brand and accent variants render neutral, because site sheets restyle those badge classes inside main.
- source: Mithtech-payload
- added: 2026-12-06

## NG25
End camera-only modes at every entry point that takes the camera. Test by clicking the real buttons in sequence, not debug hooks. A camera-only 3D view mode stayed on when a ride or journey took the camera. Two cameras fought and the scene drew from inside the planet.
- source: Mithtech-payload
- added: 2026-11-21

## NG26
Measure every element's right edge against the viewport, give single-column grids a shrinkable track, and paint all sections before full-page shots. A page-level overflow check can pass while one grid column spills past a phone viewport, and lazily painted sections screenshot blank.
- source: Splendx
- added: 2026-11-21

## NG27
Read the provider error body first. Trim the key, check its format, fall back to the public key, and test it. Trim and validate keys read from a credentials store. A pasted newline made IndexNow reject every URL, while the last four characters looked right.
- source: Mithtech-payload
- added: 2026-11-29

## NG28
Assert who caused the outcome, not only that it happened. Run several seeds and compare results. A game-style test passed for the wrong reason: the target wrecked itself, so the attacker was never tested.
- source: Mithtech-payload
- added: 2026-11-30

## NG29
Give each mode its own tuning values. Run every importing mode's test suite when a shared constant changes. Scaling a shared tuning constant changed a second mode that imports it but hard-codes related values.
- source: Mithtech-payload
- added: 2026-11-30

## NG30
Close the transport on every in-game exit path, not only on page close. Test each exit. A WebRTC host that leaves the game but keeps its tab open leaves guests playing without a host.
- source: Mithtech-payload
- added: 2026-11-30

## NG31
Before you swap a logo, grep the code for the old pixel ratio as well as the file name. Fixed-ratio 3D decal planes stretch when a logo file's aspect ratio changes, and a search for the file name misses them.
- source: Mithtech-payload
- added: 2026-12-01

## NG32
Give each WebGL gate a drawn-scene check per forced tier: no GL_INVALID console lines, enough coloured pixels. Distrust unexplained speed gains. A WebGL gate passed for days on a blank planet: no check looked at the picture, and a scene that draws nothing has great speed numbers.
- source: Mithtech-payload
- added: 2026-12-02

## NG33
Bundle the app once after linking a UI package and confirm one React copy. Dedupe in the Metro resolver or publish the package. An RN package linked by file path keeps its own React, so Metro bundles two Reacts. A Jest module map hides it and the gate passes.
- source: framith-presence-mobile
- added: 2026-12-04

## NG34
Anchor those ignore lines to the repo root, then confirm the module's native files are tracked. Expo's default ignore lines for ios and android folders, without a leading slash, also hide the native code of local Expo modules.
- source: framith-presence-mobile
- added: 2026-12-04

## NG35
Turn off redirect following for API calls, treat any redirect as a retryable error, keep an origin check as fallback. Expo 58 fetch follows redirects to other hosts and keeps custom auth headers.
- source: framith-presence-mobile
- added: 2026-12-04

## NG36
Keep the component library classes in the keep list. Check the account page and the search dialog after each prune. A CSS pruner fed by a public-page crawl strips styles from signed-in pages and click-opened UI.
- source: Mithtech-payload
- added: 2026-12-05
