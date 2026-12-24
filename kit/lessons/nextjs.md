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

## NG07
Read the Meta Embedded Signup phone and account IDs from the popup message event. Request contacts and history sync right after onboarding; that window closes after 24 hours.
- source: inbox
- added: 2026-11-17

## NG15
Delete .next/types and .next/dev/types before the typecheck that follows a merge which removes routes. After a unit deletes routes, tsc fails on stale .next/types and .next/dev/types that still import the removed pages.
- source: nextjs
- added: 2026-11-24

## NG16
When remapping content ids, compare step counts and labels per page and show a screenshot before merging. Swapping a short demo for a longer one broke a layout sized for few steps. It also put a journey under the wrong label.
- source: nextjs
- added: 2026-11-24

## NG17
When a form moves, close its old API route (410) and grep for callers first. Bots kept posting to a form API route after its page moved to another backend.
- source: nextjs
- added: 2026-11-25

## NG18
Time key gaps by the key event timestamp and drop a split burst. Check every flaky-test fix for a product cause. A flaky scanner test hid a real bug. Gaps timed at handler time split fast scans on a busy app and rang up the wrong item.
- source: nextjs
- added: 2026-11-25

## NG19
Opt React-owned rows out of the script. Load each phone screen many times and count page errors. A script that moves overflowing rows before React hydrates breaks hydration, only on phones and only on some loads.
- source: nextjs
- added: 2026-11-25

## NG20
Allow the LinkedIn add-to-profile URL in the wording guard with a comment, and test the link's parameters against an allow-list. LinkedIn's add-to-profile link needs a fixed task code that contains a banned word. The wording guard flagged it, and the unit split the string to dodge it.
- source: nextjs
- added: 2026-11-26

## NG21
After a dependency upgrade, delete the Next build folder and build with content in the database before reporting a pass. A passing Next build can hide broken pages: cached empty database results from an earlier build skip their prerender.
- source: nextjs
- added: 2026-11-28

## NG22
Set test.execArgv --no-experimental-webstorage and test.server.deps.inline for @mithtech-bengaluru. Vitest on Node 26 shadows jsdom localStorage and fails TonalDepth extensionless ESM imports.
- source: nextjs
- added: 2026-12-05

## NG25
End camera-only modes at every entry point that takes the camera. Test by clicking the real buttons in sequence, not debug hooks. A camera-only 3D view mode stayed on when a ride or journey took the camera. Two cameras fought and the scene drew from inside the planet.
- source: nextjs
- added: 2026-11-21

## NG27
Read the provider error body first. Trim the key, check its format, fall back to the public key, and test it. Trim and validate keys read from a credentials store. A pasted newline made IndexNow reject every URL, while the last four characters looked right.
- source: nextjs
- added: 2026-11-29

## NG28
Assert who caused the outcome, not only that it happened. Run several seeds and compare results. A game-style test passed for the wrong reason: the target wrecked itself, so the attacker was never tested.
- source: nextjs
- added: 2026-11-30

## NG29
Give each mode its own tuning values. Run every importing mode's test suite when a shared constant changes. Scaling a shared tuning constant changed a second mode that imports it but hard-codes related values.
- source: nextjs
- added: 2026-11-30

## NG30
Close the transport on every in-game exit path, not only on page close. Test each exit. A WebRTC host that leaves the game but keeps its tab open leaves guests playing without a host.
- source: nextjs
- added: 2026-11-30

## NG31
Before you swap a logo, grep the code for the old pixel ratio as well as the file name. Fixed-ratio 3D decal planes stretch when a logo file's aspect ratio changes. A search for the file name misses them.
- source: nextjs
- added: 2026-12-01

## NG32
Give each WebGL gate a drawn-scene check per forced tier: no GL_INVALID console lines, enough coloured pixels. Distrust unexplained speed gains. A WebGL gate passed for days on a blank planet. No check looked at the picture, and a scene that draws nothing has great speed numbers.
- source: nextjs
- added: 2026-12-02

## NG33
Bundle the app once after linking a UI package and confirm one React copy. Dedupe in the Metro resolver or publish the package. An RN package linked by file path keeps its own React, so Metro bundles two Reacts. A Jest module map hides it and the gate passes.
- source: nextjs
- added: 2026-12-04

## NG34
Anchor the Expo ios and android ignore lines to the repo root, then confirm git tracks the module's native files. Expo's default ignore lines for ios and android folders have no leading slash. They also hide the native code of local Expo modules.
- source: nextjs
- added: 2026-12-04

## NG35
Turn off redirect following for API calls, treat any redirect as a retryable error, keep an origin check as fallback. Expo 58 fetch follows redirects to other hosts and keeps custom auth headers.
- source: nextjs
- added: 2026-12-04

## NG36
Keep the component library classes in the keep list. Check the account page and the search dialog after each prune. A CSS pruner fed by a public-page crawl strips styles from signed-in pages and click-opened UI.
- source: nextjs
- added: 2026-12-05

## NG37
Approve one picture at a time by its id. Check the changed files before you commit, and restore every reference image that was not approved. An approve run of a picture check records whole pages again, so it also changes images nobody approved.
- source: tonaldepth
- added: 2026-12-16
