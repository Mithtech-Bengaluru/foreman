# Lessons: Other stacks (Go, Flutter, Python, Tally TDL, Docker/k3s)
- stack: other

## OG05
Compress float WAV masters with WavPack and integer WAVs with FLAC. Delete a WAV only when the decoded sample digests match. FLAC cannot store 32-bit float audio exactly, so float WAV masters fail a lossless check after FLAC conversion.
- source: an app
- added: 2026-11-24

## OG07
Remove every manual step before maintenance starts. Arm a server timer that rolls back and reopens without any session. A rollout held seven sites in maintenance for hours while a hook-blocked step waited on a person.
- source: an app
- added: 2026-11-26

## OG08
Pin the image tag literally in compose after an upgrade, and check the resolved images before you recreate. A stale TAG value in a server env file overrode the compose default and rolled Twenty back after a stepped upgrade.
- source: an app
- added: 2026-11-17

## OG10
Owner rule: save every brag or promo video in the coding root folder 000.Video, one subfolder per repo, never inside a repo. Brag and promo videos were saved inside project folders as untracked promo_video folders, up to 369 MB per repo.
- source: two-macs
- added: 2026-11-18

## OG17
Verify each upload by hash and store any file that changes in base64 form. Infisical trims trailing newlines from secret values, so whole-file secrets may not round-trip.
- source: an app
- added: 2026-11-19

## OG18
Build and run the linter with the same Go version that CI uses. An older Go linter release cannot read packages built by a newer Go release, so lint fails on typecheck.
- source: an app
- added: 2026-11-21

## OG19
Derive arc flags from the arc centre in code, and check each glyph change with a silhouette IoU against the source. Hard-coded SVG arc flags can pick the mirror circle when the span nears 180 degrees and silently bloat a shape.
- source: an app
- added: 2026-11-29

## OG20
Compare costs with switches flipped on one page, repeated and interleaved, and treat build-to-build timings under load as unproven. On a shared machine, timings taken from separate page loads differed two to three times, which led a bisect to blame the wrong merge.
- source: an app
- added: 2026-11-29

## OG21
Pause shadow updates when the camera is beyond the shadow fade. Count shadow draws in each view, since counts stay exact under load. A shadow pass kept drawing never-culled objects in views with no visible shadow, and cost more GPU time than the shadow sampling.
- source: an app
- added: 2026-11-29

## OG22
After moving a pixel check, view each patch and compare the smallest added defect that fails it with the old one. A moved pixel check passed with a patch that was mostly sky, so it had become weaker without failing.
- source: an app
- added: 2026-11-30

## OG23
When scenery gets colliders, keep its planting off every trigger pad and run the gate line that drives through each trigger. Making scattered scenery solid in a 3D world can block triggers and paths it stands on (trees on a portal pad).
- source: an app
- added: 2026-11-30

## OG24
Walk back from the end by index or use trimEnd, and test by growth ratio with two lengths. A JavaScript pattern for a run of characters anchored only at the end costs square time on long untrusted text.
- source: an app
- added: 2026-12-13

## OG25
List the connected browsers and check each one's sign-in before asking the user to sign in again. The browser extension was linked to two Chrome browsers, and the admin sign-in was in the browser not in use.
- source: an app
- added: 2026-12-11

## OG26
In Node, write a large answer to a pipe with process.stdout.write(text, () => process.exit(0)), never console.log then process.exit. The parent read only the first 64 KB and failed to parse the JSON.
- source: foreman
- added: 2026-12-15
