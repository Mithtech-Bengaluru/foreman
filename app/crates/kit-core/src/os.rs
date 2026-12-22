//! What differs per operating system, for the session start: port of kit/lib/os.mjs.
//! Loads common.json and the file of this system, never another system's.
use crate::{env, js};
use serde_json::Value;
use std::io::Write;
use std::path::Path;

const COMMON: &str = include_str!("../../../../kit/os/common.json");
fn built_in(os: &str) -> Option<&'static str> {
    match os {
        "macos" => Some(include_str!("../../../../kit/os/macos.json")),
        "linux" => Some(include_str!("../../../../kit/os/linux.json")),
        "windows" => Some(include_str!("../../../../kit/os/windows.json")),
        _ => None,
    }
}
fn on_path(cmd: &str, os: &str) -> bool {
    let name = if os == "windows" { format!("{cmd}.exe") } else { cmd.to_string() };
    std::env::var_os("PATH").is_some_and(|p| std::env::split_paths(&p).any(|d| d.join(&name).exists()))
}

/// One line of advice for Claude (empty when there is none), and lines for Claude's shell.
pub fn setup() -> (String, Vec<String>) {
    let os = env::foreman("OS").unwrap_or_else(|| std::env::consts::OS.to_string());
    let own = built_in(&os).map(|b| (os.as_str(), b));
    let (mut texts, mut lines) = (Vec::new(), Vec::new());
    for (name, fallback) in own.into_iter().chain([("common", COMMON)]) {
        let set = env::parse(&env::kit_file(&format!("os/{name}.json"), fallback)).unwrap_or_default();
        let list = |k: &str| set.get(k).and_then(Value::as_array).cloned().unwrap_or_default();
        texts.extend(
            list("lines")
                .iter()
                .filter(|l| l.get("needs").and_then(Value::as_str).is_none_or(|n| on_path(n, &os)))
                .filter_map(|l| l.get("text").map(js::string)),
        );
        lines.extend(list("env").iter().map(js::string));
    }
    (if texts.is_empty() { String::new() } else { format!("shell: {}", texts.join(" ")) }, lines)
}
/// Claude Code runs CLAUDE_ENV_FILE before each of its shell commands. Other hooks write there too: only add what is missing.
pub fn write_env(lines: &[String]) {
    let Some(file) = env::var("CLAUDE_ENV_FILE") else { return };
    let text = env::read_text(Path::new(&file));
    let add: Vec<&str> = lines.iter().map(String::as_str).filter(|l| !text.split('\n').any(|h| h == *l)).collect();
    if add.is_empty() {
        return;
    }
    let gap = if text.is_empty() || text.ends_with('\n') { "" } else { "\n" };
    // a setting must never stop the session start
    let _ = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(&file)
        .and_then(|mut f| f.write_all(format!("{gap}{}\n", add.join("\n")).as_bytes()));
}
