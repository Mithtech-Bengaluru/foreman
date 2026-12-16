//! foreman-hook guard | route-guard | session-start: the same stdin, stdout and exit codes as kit/hooks/*.mjs.
//! The rules are in kit-core. This file reads the input, writes the output, and hands over to Node when
//! this build cannot answer exactly as the Node hook would.
use kit_core::guard::{Decision, Kind};
use kit_core::{env, guard, js, route, session};
use serde_json::{json, Value};
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};

const HOOKS: [&str; 3] = ["guard", "route-guard", "session-start"];

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let first = args.first().map(String::as_str).unwrap_or("");
    // install.mjs asks whether this build was ported from a kit's current sources
    if first == "--check" {
        let stale = args.get(1).map_or(vec!["(no folder)"], |k| kit_core::stale(Path::new(k)));
        if !stale.is_empty() {
            println!("{}", stale.join(", "));
        }
        std::process::exit(i32::from(!stale.is_empty()));
    }
    if first == "--version" {
        println!("foreman-hook {}", env!("CARGO_PKG_VERSION"));
        return;
    }
    let Some(hook) = HOOKS.into_iter().find(|h| *h == first) else {
        eprintln!("usage: foreman-hook {}", HOOKS.join("|"));
        std::process::exit(1);
    };
    let mut raw = Vec::new();
    let _ = std::io::stdin().read_to_end(&mut raw);
    fault("crash");
    std::process::exit(run(hook, &raw));
}

/// The tests make the binary fail on purpose. A panic only ever leads to a closed answer.
fn fault(at: &str) {
    if std::env::var("FOREMAN_HOOK_FAULT").is_ok_and(|v| v == at) {
        panic!("test fault: {at}");
    }
}
// never panic on a closed pipe: a lost write must not turn a deny into a crash
fn say(text: &str) {
    let _ = std::io::stdout().write_all(text.as_bytes());
    let _ = std::io::stdout().flush();
}
fn warn(text: &str) {
    let _ = std::io::stderr().write_all(text.as_bytes());
}

/// None without a known kit: a relative path would run a script out of the project being worked on.
fn kit() -> Option<PathBuf> {
    env::kit_dir()
}
fn stale() -> bool {
    kit().is_some_and(|k| !kit_core::stale(&k).is_empty())
}
/// `node` from PATH, else the one the desktop app ships: beside this binary, or where the app is installed
/// (install.mjs copies only this binary to the claude folder).
fn nodes() -> Vec<PathBuf> {
    let name = format!("foreman-node{}", std::env::consts::EXE_SUFFIX);
    let mut places: Vec<PathBuf> =
        std::env::current_exe().ok().and_then(|e| Some(e.parent()?.to_path_buf())).into_iter().collect();
    if cfg!(target_os = "macos") {
        places.extend(
            ["/Applications", &format!("{}/Applications", env::home())].map(|d| Path::new(d).join("Foreman.app/Contents/MacOS")),
        );
    } else if cfg!(windows) {
        places.push(
            env::var("LOCALAPPDATA").map_or_else(|| Path::new(&env::home()).join("AppData/Local"), PathBuf::from).join("Foreman"),
        );
    } else {
        places.push("/usr/bin".into());
    }
    std::iter::once(PathBuf::from("node")).chain(places.into_iter().map(|d| d.join(&name))).collect()
}
/// Run the Node hook with the same input. None: no Node, or no hook file.
fn node_hook(hook: &str, raw: &[u8]) -> Option<i32> {
    let script = kit()?.join("hooks").join(format!("{hook}.mjs"));
    if !script.is_file() {
        return None;
    }
    for node in nodes() {
        let Ok(mut child) = Command::new(node).arg(&script).stdin(Stdio::piped()).spawn() else {
            continue;
        };
        if let Some(mut pipe) = child.stdin.take() {
            let _ = pipe.write_all(raw);
        }
        return child.wait().ok().and_then(|s| s.code());
    }
    None
}
/// No Node to ask: the person decides. Never let an uncheckable call pass unseen.
fn unchecked() -> String {
    let why = if stale() {
        "foreman-hook is older than the kit and Node was not found, so this call is not fully checked. Run install.mjs again"
    } else {
        "the guard could not fully check this call"
    };
    format!("Foreman: {why}.")
}
fn answer(what: &str, reason: &str) {
    say(&format!(
        r#"{{"hookSpecificOutput":{{"hookEventName":"PreToolUse","permissionDecision":"{what}","permissionDecisionReason":{}}}}}"#,
        json!(reason)
    ));
}

fn run(hook: &str, raw: &[u8]) -> i32 {
    // a kit newer or older than this build: its own Node hooks are right
    if stale() {
        if let Some(code) = node_hook(hook, raw) {
            return code;
        }
        js::set_unsure();
    }
    let text = String::from_utf8_lossy(raw);
    let text = if text.is_empty() { "{}" } else { &text };
    // `null` makes the Node hooks report their own error: let them
    let input = env::parse(text).filter(|v| !v.is_null());
    let guarded = hook != "session-start";
    match (hook, input) {
        ("guard", Some(input)) => guard_hook(&input, raw),
        ("route-guard", Some(input)) => route_hook(&input, raw),
        ("session-start", input) => session_hook(&input.unwrap_or_default()),
        _ => node_hook(hook, raw).unwrap_or_else(|| {
            // JSON that Node reads and this build cannot; anything else Node lets through too
            if guarded && env::parse(text).is_none() && env::is_json(text) {
                answer("ask", &unchecked());
            }
            0
        }),
    }
}

fn guard_hook(input: &Value, raw: &[u8]) -> i32 {
    // a broken guard must not stop work: Node decides, else the person
    let mut d = std::panic::catch_unwind(|| {
        fault("decide");
        guard::decide(input)
    })
    .unwrap_or_else(|_| {
        js::set_unsure();
        None
    });
    if js::unsure() {
        if let Some(code) = node_hook("guard", raw) {
            return code;
        }
        if !d.as_ref().is_some_and(|d| d.kind == Kind::Deny) {
            d = Some(Decision { kind: Kind::Ask, reason: unchecked() });
        }
    }
    let Some(d) = d else { return 0 };
    if d.kind != Kind::Allow {
        // report only: it must never lose the decision
        let _ = std::panic::catch_unwind(|| log(input, &d));
    }
    if d.kind == Kind::Deny {
        warn(&format!("{}\n", d.reason));
        return 2;
    }
    answer(if d.kind == Kind::Allow { "allow" } else { "ask" }, &d.reason);
    0
}
/// Report only, for Foreman: which rule blocked or asked, never the command text. A failed write changes nothing.
fn log(input: &Value, d: &Decision) {
    fault("log");
    let file = env::claude_dir().join("foreman").join("guard.jsonl");
    if std::fs::metadata(&file).is_ok_and(|m| m.len() > 2_000_000) {
        let _ = std::fs::rename(&file, file.with_extension("jsonl.1"));
    }
    let why = d.reason.strip_prefix("Foreman: ").unwrap_or(&d.reason);
    let why = why.split(" If this block is wrong").next().unwrap_or(why);
    let get = |k: &str| input.get(k).filter(|v| js::truthy(Some(v))).cloned().unwrap_or_else(|| Value::String(String::new()));
    let text = |s: &str| Value::String(s.to_string());
    let line = format!(
        "{{\"t\":{},\"id\":{},\"d\":{},\"tool\":{},\"why\":{},\"cwd\":{}}}\n",
        text(&env::iso(env::now_ms())),
        get("tool_use_id"),
        text(if d.kind == Kind::Deny { "deny" } else { "ask" }),
        get("tool_name"),
        text(js::slice(why, 200)),
        get("cwd")
    );
    if let Some(dir) = file.parent() {
        let _ = std::fs::create_dir_all(dir);
    }
    let _ = std::fs::OpenOptions::new().create(true).append(true).open(file).and_then(|mut f| f.write_all(line.as_bytes()));
}

fn route_hook(input: &Value, raw: &[u8]) -> i32 {
    let result = std::panic::catch_unwind(|| {
        fault("route");
        route::run(input, &kit().unwrap_or_default().to_string_lossy())
    })
    .unwrap_or_else(|_| {
        js::set_unsure();
        Err("internal error".into())
    });
    if js::unsure() {
        if let Some(code) = node_hook("route-guard", raw) {
            return code;
        }
        // a block stands; anything else could skip a money or permissions floor
        if !result.as_ref().is_ok_and(|o| o.code == 2) {
            answer("ask", &unchecked());
            return 0;
        }
    }
    match result {
        Ok(o) => {
            say(&o.out);
            warn(&o.err);
            o.code
        }
        Err(e) => {
            warn(&format!("foreman route-guard error (fail open): {e}\n"));
            0
        }
    }
}

fn session_hook(input: &Value) -> i32 {
    let s = session::run(input);
    if let Some(kit) = kit() {
        for job in s.background {
            spawn_detached(
                &kit.join("scripts").join(job[0]),
                if job[0] == "skills.mjs" { &["sync", "--background"] } else { &["--background"] },
            );
        }
    }
    if js::unsure() {
        say("kit: foreman-hook is older than the kit and Node was not found. Guard calls will ask; run install.mjs again.\n");
    }
    say(&s.text);
    0
}
/// An update job that outlives the hook.
fn spawn_detached(script: &Path, args: &[&str]) {
    for node in nodes() {
        let mut c = Command::new(node);
        c.arg(script).args(args).stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null());
        #[cfg(unix)]
        std::os::unix::process::CommandExt::process_group(&mut c, 0);
        #[cfg(windows)]
        // DETACHED_PROCESS | CREATE_NEW_PROCESS_GROUP
        std::os::windows::process::CommandExt::creation_flags(&mut c, 0x0000_0008 | 0x0000_0200);
        if c.spawn().is_ok() {
            return;
        }
    }
}
