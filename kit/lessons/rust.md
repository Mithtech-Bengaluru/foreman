# Lessons: Rust
- stack: rust

## RG01
Add the register and remove listener commands to the command list and default permissions of a Tauri 2 mobile plugin. Then test on an emulator. Without them, events never reach the UI.
- source: inbox
- added: 2026-11-17

## RG02
Request the local network permission in Android 17 (API 37) apps that reach private addresses. Debug builds always need it; release builds need it only for private LAN servers.
- source: inbox
- added: 2026-11-17

## RG05
Name only existing folders as members. Mark folders that later units create as excluded. A Rust workspace member pattern that matches no folder is read as a literal path, and every build fails until that folder exists.
- source: a Rust app
- added: 2026-11-19

## RG06
Keep com.sun.jna.** and uniffi.** in proguard-rules.pro. Set cdylib_name to the Tauri lib and re-export scaffolding. Tauri Android release: R8 strips JNA, so UniFFI Kotlin fails with UnsatisfiedLinkError. tauri-android needs compileSdk 36+.
- source: a Rust app
- added: 2026-11-20

## RG07
Remove addresses with a plain remove patch and read the identity back, read credentials from the admin identity, and accept challenges up to eight kibibytes. Ory Kratos v26 refuses the JSON Patch test operation, its session lookup carries no credentials, and Ory Hydra v26 challenges are about two kilobytes long.
- source: a Rust app
- added: 2026-11-21

## RG08
Take the Java VM from the main webview JNI handle after the window exists, then open the vault with it. A Tauri Android keystore adapter needs the app Java VM, and crates that forbid unsafe code cannot build one from a raw pointer.
- source: a Rust app
- added: 2026-11-28

## RG09
Write every grant in both the brief owns block and the units table, and make coordinator brief edits on the work branch before merging it into the unit branch. A worker's owned-file list comes from the brief's owns block, so a grant written only in the units table never reaches the guard hook and the worker is blocked.
- source: a Rust app
- added: 2026-11-28

## RG11
Give poll-until-caught-up test helpers a 60 s budget and run the gate with RUST_TEST_THREADS=2 under load. Outbox-consumer catch-up loops in DB tests timed out at 10 s when other benches loaded the Mac (load ~9).
- source: a Rust app
- added: 2026-11-30

## RG13
Reach every test state only through the real install and start path, and have verifiers compare each setup step with production. Integration tests set a keychain by hand and claimed to match production, hiding that a paired device never joined.
- source: a Rust app
- added: 2026-12-02

## RG14
Build such test inputs on a temporary folder, and never read sibling folders of the crate. A test that reads repo files outside its own crate failed when the gate tested each crate alone in a copy.
- source: a Rust app
- added: 2026-12-03

## RG16
Compile each compile-fail block once as a plain doctest and confirm it fails with only the named error. Stable rustdoc ignores the error code on a compile-fail doctest, so a block can fail for an unrelated reason and still pass.
- source: a Rust app
- added: 2026-12-04

## RG17
Silence the deprecation lint on each calling statement, with an expectation so it warns when rustls lifts it. The newest rustls release marks its ring provider deprecated, so a crate that needs that release breaks lint gates at every ring call site.
- source: a Rust app
- added: 2026-12-06
