# ui: reference

Rare rules and lessons. Generated from `kit/rules/` and `kit/lessons/`; edit those files, not this one.

## Lessons
- FG60: Mark Installed Application is_setup_complete=1 on the test site before serving it for screenshots. A bare test site made with new-site never finishes the setup wizard, so /desk loops on reload during UI gate screenshots.
- FG61: Set the site host name to the origin the browser uses and restart the serve process, which caches site config. Signed file links built from the site host name pointed at the wrong port behind the preview pane, so the browser sent no session cookie and images failed.
- FG66: Version Desk assets by content, and let captures wait until the network is idle. A Desk asset version tied only to the app version keeps edited CSS cached, so screenshots show old styles.
- FG74: Record measured facts in a report.json next to every shot set. Screenshot runs that record facts per shot (tab rows, selected tab in view, title count) catch layout faults the eye misses.
- FG75: Set breadcrumbs when the page shows, and test app layout against the built core TonalDepth styles. Desk replaces page breadcrumbs set during page load, and the core TonalDepth tab rule for small screens wins over a plain app rule.
- FG87: Give the scratch bench its own sites/assets: per-app public symlinks plus an assets.json built from the dist files, then restart serve. A scratch bench symlinked to frappe16 serves 404 desk bundles when it reuses the shared sites/assets and its stale assets.json.
- NG05: Compose TonalDepth pages without a bare main element, and write actions as buttons. Compat styles hit a bare main, and link colour beats component classes.
- NG06: Check layouts at the real inner width; the browser pane can be narrower than requested. Test a minimum width per main area, and set the theme per check. Confirm that the pane is visible; a hidden pane freezes animations.
- NG08: Attach Playwright to an Android WebView through its Android device API, not plain CDP. Clear colour-scheme emulation before theme checks.
- NG09: Fix design-system faults in core as tokens, publish a new version, then remove the local patch from the consumer. A design fault found in one consumer (a pale dark field border) was first patched locally, so every other consumer kept the fault.
- NG10: Place a zero-specificity reset for controls inside a field wrap after the global ring rule, and pin it with a contract test. Fields showed two focus rings: the wrap ring on focus-within plus the global focus-visible ring on the bare input.
- NG12: Give every state of a shadow ladder the same layer order and count, and fill unused slots with zero-alpha layers, never none. Shadow tokens with different layer counts snap instead of animating between rest, hover and press.
- NG14: Put the webkit-prefixed backdrop-filter first in every component stylesheet. Lightningcss in a Vite build drops an unprefixed backdrop-filter that comes before its webkit twin, so blurred scrims render flat.
- NG23: Add td-root to the body class and use the filled variant for the one primary action per page. TonalDepth styles text and links only under a td-root ancestor, and its papaya button is the filled variant, not primary.
- NG24: Build type-coloured pills from the core badge plus the soft and soft-text tokens, and check colours on the built page, not in the component. On mith.tech the TonalDepth React Badge brand and accent variants render neutral, because site sheets restyle those badge classes inside main.
- NG26: Measure every element's right edge against the viewport, give single-column grids a shrinkable track, and paint all sections before full-page shots. A page-level overflow check can pass while one grid column spills past a phone viewport, and lazily painted sections screenshot blank.
- OG02: Turn off window occlusion detection in the test host app. A hidden WKWebView window pauses animation frames, so webview benchmarks read no frames.
- OG03: Use them in shadows only, and add a test that rejects them as a background. TonalDepth depth tokens named row, raised and inset hold shadow values, not colours.
- OG04: Drive hover and press with real Input mouse events, focus after a real key press, hold the button through the screenshot and crop the whole cell. Headless CDP forcePseudoState on an inner element does not give its ancestors hover or focus-within, so visual QA crops miss wrapper rings and states.
- RG10: Check every new screen in a real browser early. A circular UI import can pass unit tests but blank the app in a real browser.
- UG01: Group waiting items apart with no badge or input. Show what was sent, photos as pictures, the date, and that nothing more is needed. Owner rule: anything waiting for approval must be obvious. A photo shown as a file path, or a Required now badge on a pending row, reads as broken.
