# other-stack: reference

Rare rules and lessons. Generated from `kit/rules/` and `kit/lessons/`; edit those files, not this one.

## Lessons
- OG01: Give the hook an off switch (MITHTECH_NO_BACKGROUND) and set it in the test env. Remove the temp folder on every exit path. A test that runs a hook must switch off the detached children the hook starts. They outlive the test and refill its deleted temp folder (about 1 GB a run here).
- OG02: Turn off window occlusion detection in the test host app. A hidden WKWebView window pauses animation frames, so webview benchmarks read no frames.
- OG03: Use them in shadows only, and add a test that rejects them as a background. TonalDepth depth tokens named row, raised and inset hold shadow values, not colours.
- OG04: Drive hover and press with real Input mouse events, focus after a real key press, hold the button through the screenshot and crop the whole cell. Headless CDP forcePseudoState on an inner element does not give its ancestors hover or focus-within, so visual QA crops miss wrapper rings and states.
- OG05: Compress float WAV masters with WavPack and integer WAVs with FLAC. Delete a WAV only when the decoded sample digests match. FLAC cannot store 32-bit float audio exactly, so float WAV masters fail a lossless check after FLAC conversion.
- OG06: Do every human step before maintenance starts, and put a time limit on maintenance with an automatic reopen. A rollout held seven sites in maintenance for 2.5 hours while it waited on a person to run one blocked step.
- OG07: Before maintenance, remove manual steps and arm a server timer that rolls back and reopens without any session. A rollout held 7 sites in maintenance for hours while a hook-blocked step waited on a person.
- OG08: Pin the image tag literally in compose after an upgrade, and check the resolved images before you recreate. A stale TAG value in a server env file overrode the compose default and rolled Twenty back after a stepped upgrade.
- OG09: Remove test temp dirs with rmSync maxRetries and retryDelay. Kit test cleanup failed about half the runs with ENOTEMPTY because detached hook children still wrote into the temp dir.
- OG10: Owner rule: save every brag or promo video in the coding root folder 000.Video, one subfolder per repo, never inside a repo. Brag and promo videos were saved inside project folders as untracked promo_video folders, up to 369 MB per repo.
- OG11: Make ship run 'git remote set-head origin -a' and check that the registry main exists on origin before it diffs. A stale local origin/HEAD (or a wrong registry main) made git ship diff against the wrong base and say 'nothing to ship'.
- OG12: Add registry tombstones: register skips a path marked deleted until a user clears it. A deleted repo came back in repos.json because the other Mac still had the folder and its hourly register re-added it.
- OG13: Make writeRegistry throw unless the path ends in repos.json. WriteRegistry was called with the shared folder instead of the file and wrote a tmp file in the Syncthing root.
- OG14: Fixed in kit PR 21: ship now names the origin repository on every pull request call. Ship opened pull requests on the upstream fork when a repo had a second remote named upstream.
- OG15: Fixed in kit PR 21: ship now matches only real Syncthing conflict copies. Ship refused a repo because an ordinary file name contained the words sync conflict.
- OG16: Sort branch diffs into junk and real work first. Back up and drop branches that hold only junk before anyone reviews them. Most branches the other Mac pushed after the freeze held only Syncthing temp files, caches and build output.
- OG17: Verify each upload by hash and store any file that changes in base64 form. Infisical trims trailing newlines from secret values, so whole-file secrets may not round-trip.
- OG18: Build and run the linter with the same Go version that CI uses. An older Go linter release cannot read packages built by a newer Go release, so lint fails on typecheck.
- OG19: Derive arc flags from the arc centre in code, and check each glyph change with a silhouette IoU against the source. Hard-coded SVG arc flags can pick the mirror circle when the span nears 180 degrees and silently bloat a shape.
- OG20: Compare costs with switches flipped on one page, repeated and interleaved, and treat build-to-build timings under load as unproven. On a shared machine, timings taken from separate page loads differed two to three times, which led a bisect to blame the wrong merge.
- OG21: Pause shadow updates when the camera is beyond the shadow fade. Count shadow draws in each view, since counts stay exact under load. A shadow pass kept drawing never-culled objects in views with no visible shadow, and cost more GPU time than the shadow sampling.
- OG22: After moving a pixel check, view each patch and compare the smallest added defect that fails it with the old one. A moved pixel check passed with a patch that was mostly sky, so it had become weaker without failing.
- OG23: When scenery gets colliders, keep its planting off every trigger pad and run the gate line that drives through each trigger. Making scattered scenery solid in a 3D world can block triggers and paths it stands on (trees on a portal pad).
- OG24: Walk back from the end by index or use trimEnd, and test by growth ratio with two lengths. A JavaScript pattern for a run of characters anchored only at the end costs square time on long untrusted text.
- OG25: List the connected browsers and check each one's sign-in before asking the user to sign in again. The browser extension was linked to two Chrome browsers, and the admin sign-in was in the browser not in use.
- OG26: In Node, write a large answer to a pipe with process.stdout.write(text, () => process.exit(0)), never console.log then process.exit. The parent read only the first 64 KB and failed to parse the JSON.
