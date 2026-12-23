//! SessionStart: port of kit/hooks/session-start.mjs and the one line of lib/agents.mjs.
use crate::env::{self, git};
use crate::js::{self, truthy, Re};
use crate::os;
use serde_json::{json, Value};
use std::path::{Path, PathBuf};

const MINIMAX_USES: &[(&str, &str)] = &[
    ("copy", "Copy and scripts"),
    ("images", "Images"),
    ("video", "Video"),
    ("music", "Music"),
    ("seo", "SEO and marketing checks"),
    ("search", "Web search and image reading"),
];
const KNOWN: &[(&str, &str)] = &[
    ("codex", "Codex CLI"),
    ("gemini", "Gemini CLI"),
    ("aider", "Aider"),
    ("opencode", "OpenCode"),
    ("goose", "Goose"),
    ("qwen", "Qwen Code"),
    ("cursor-agent", "Cursor CLI"),
    ("copilot", "GitHub Copilot CLI"),
    ("amp", "Amp"),
    ("kimi", "Kimi CLI"),
    ("ollama", "Ollama"),
    ("lmstudio", "LM Studio"),
    ("cursor", "Cursor"),
    ("windsurf", "Windsurf"),
    ("chatgpt", "ChatGPT"),
];

/// The one line about the AI helper choices, or empty when every choice is the default.
fn agents_line(cfg: &Value) -> String {
    let a = cfg.get("agents");
    let m = a.and_then(|a| a.get("minimax"));
    let not_false = |v: Option<&Value>| v.and_then(Value::as_bool) != Some(false);
    let off: Vec<String> = MINIMAX_USES
        .iter()
        .filter(|u| !not_false(m.and_then(|m| m.get("uses")).and_then(|x| x.get(u.0))))
        .map(|u| u.1.to_lowercase())
        .collect();
    let mut parts = Vec::new();
    if !not_false(m.and_then(|m| m.get("on"))) {
        parts.push("MiniMax is off: do creative and marketing work yourself".to_string());
    } else if !off.is_empty() {
        parts.push(format!("MiniMax is off for {}: do those yourself", off.join(", ")));
    }
    let others = a.and_then(|a| a.get("others")).and_then(Value::as_object);
    let mut on = false;
    for (id, o) in others.into_iter().flatten() {
        if !truthy(o.get("on")) {
            continue;
        }
        on = true;
        let name = KNOWN.iter().find(|k| k.0 == id).map_or(id.as_str(), |k| k.1);
        let part = |k: &str| o.get(k).filter(|v| truthy(Some(v))).map(js::string);
        let used = part("use").map_or(String::new(), |u| format!(" for: {u}"));
        let model = part("model").map_or(String::new(), |m| format!(" (model {m})"));
        parts.push(format!("{name} may be used{used}{model}"));
    }
    if parts.is_empty() {
        return String::new();
    }
    format!("agents (set in Foreman): {}.{}", parts.join(". "), if on { " Use no other AI helper." } else { "" })
}

fn read_dir_sorted(d: &str) -> Vec<String> {
    let mut v: Vec<String> = std::fs::read_dir(d)
        .map(|rd| rd.filter_map(Result::ok).map(|e| e.file_name().to_string_lossy().into_owned()).collect())
        .unwrap_or_default();
    v.sort();
    v
}

/// What the hook prints, and the background jobs it wants started (script name and arguments under kit/scripts).
pub struct Session {
    pub text: String,
    pub background: Vec<[&'static str; 2]>,
}

pub fn run(input: &Value) -> Session {
    let cwd = input
        .get("cwd")
        .filter(|v| truthy(Some(v)))
        .and_then(Value::as_str)
        .map(String::from)
        .unwrap_or_else(|| std::env::current_dir().map(|d| d.to_string_lossy().into_owned()).unwrap_or_default());
    let (mut out, mut safety, mut notes) = (Vec::<String>::new(), Vec::<String>::new(), Vec::<String>::new());

    let state = env::claude_dir().join("foreman.state.json");
    let mut st = env::read_json(&state).filter(Value::is_object).unwrap_or_else(|| json!({}));
    if truthy(st.get("skillsMessage")) && !truthy(st.get("skillsShown")) {
        notes.push(js::string(&st["skillsMessage"]));
        st["skillsShown"] = json!(true);
        env::write_json(&state, &st);
    }
    // FOREMAN_NO_BACKGROUND: the tests set it, so no detached child outlives them
    let mut background = Vec::new();
    if env::foreman("NO_BACKGROUND").is_none() {
        for (stamp, job) in [("lastSkillSync", ["skills.mjs", "sync"])] {
            let due = !truthy(st.get(stamp))
                || st
                    .get(stamp)
                    .and_then(Value::as_str)
                    .and_then(env::parse_iso)
                    .is_some_and(|t| env::now_ms() - t > 24 * 3_600_000);
            if due {
                st[stamp] = json!(env::iso(env::now_ms()));
                env::write_json(&state, &st);
                background.push(job);
            }
        }
    }

    let toplevel = git(&cwd, &["rev-parse", "--show-toplevel"]);
    let in_repo = !toplevel.is_empty();
    let top = if in_repo { toplevel } else { cwd.clone() };
    let branch = Some(git(&cwd, &["rev-parse", "--abbrev-ref", "HEAD"])).filter(|b| !b.is_empty()).unwrap_or_else(|| "-".into());
    let path = |f: &str| Path::new(&top).join(f);
    let has = |f: &str| path(f).exists();
    let pkg = env::read_text(&path("package.json"));
    let stack = if has("apps") && has("sites") {
        "frappe bench"
    } else if has("hooks.py") || read_dir_sorted(&top).iter().any(|x| path(x).join("hooks.py").exists()) {
        "frappe app"
    } else if Re::new("@medusajs/", "").test(&pkg) {
        "medusa"
    } else if pkg.contains("\"next\"") {
        "nextjs"
    } else if has("Cargo.toml") {
        "rust"
    } else if has("go.mod") {
        "go"
    } else if has("pubspec.yaml") {
        "flutter"
    } else if has("pyproject.toml") {
        "python"
    } else if has("package.json") {
        "js"
    } else {
        "other"
    };
    let skill = match stack {
        "frappe bench" | "frappe app" => "frappe-dev",
        "medusa" => "medusa-dev",
        "nextjs" | "js" => "nextjs-js",
        "rust" => "rust-dev",
        _ => "other-stack",
    };
    let children: Vec<String> = if in_repo {
        Vec::new()
    } else {
        read_dir_sorted(&top).into_iter().filter(|x| !x.starts_with('.') && path(x).join(".git").exists()).collect()
    };
    let name = js::basename(&top);
    if !in_repo && stack == "other" && !children.is_empty() {
        out.push(format!(
            "project: none ({name} holds {} repos, for example {}). Name the repo you work in; skip project steps until then.",
            children.len(),
            children.iter().take(3).cloned().collect::<Vec<_>>().join(", ")
        ));
    } else {
        out.push(format!(
            "project: {name} | stack: {stack} | branch: {branch} | skill: foreman:{skill}{}",
            if stack == "frappe bench" { " | each app under apps/ is its own repo" } else { "" }
        ));
    }
    // hooks run from the plugin cache, scripts from the clone: say so when they differ
    let cfg = env::local_config();
    if env::local_config_broken() {
        safety.push("kit: ~/.claude/foreman.local.json is not valid JSON, so the protected sites and other settings are unknown. Tell the user.".into());
    }
    if let Some(clone) = cfg.get("kitPath").and_then(Value::as_str).filter(|p| !p.is_empty()) {
        let v = js::trim(&env::read_text(&Path::new(clone).join("kit").join("VERSION"))).to_string();
        if !v.is_empty() && v != env::kit_version() {
            safety.push(format!(
                "kit: hooks are v{} but scripts are v{v}. Run node {} --update, then restart.",
                env::kit_version(),
                Path::new(clone).join("kit").join("install.mjs").display()
            ));
        }
    }
    if stack.starts_with("frappe") {
        let rules = env::rules();
        let mut prot: Vec<String> = Vec::new();
        for s in [&rules, &cfg]
            .iter()
            .flat_map(|v| v.get("protectedSites").and_then(Value::as_array).into_iter().flatten())
            .map(js::string)
        {
            if !prot.contains(&s) {
                prot.push(s);
            }
        }
        if !prot.is_empty() {
            safety.push(format!("protected sites (real data, never touch): {}", prot.join(", ")));
        }
        if let Some(apps) = env::find_up(&top, "sites/apps.txt") {
            let frappe = Path::new(&apps).parent().and_then(Path::parent).map(|b| b.join("apps").join("frappe"));
            let at: u64 = frappe.map(|f| git(&f.to_string_lossy(), &["log", "-1", "--format=%ct"])).and_then(|t| t.parse().ok()).unwrap_or(0);
            let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(0, |d| d.as_secs());
            let days = now.saturating_sub(at) / 86400;
            if at > 0 && days > 35 {
                safety.push(format!(
                    "bench: the installed Frappe release is {days} days old; the monthly update is due. Offer it (rule F29, pattern bench-update)."
                ));
            }
        }
    }
    // a settings file that does not parse is ignored by Claude Code, deny rules included
    for f in ["settings.json", "settings.local.json"] {
        let text = env::read_text(&path(".claude").join(f));
        let text = js::trim(&text);
        if !text.is_empty() && env::parse(text).is_none() {
            safety.push(format!("kit: .claude/{f} is not valid JSON, so its rules (deny too) may not be active. Tell the user."));
        }
    }

    let tasks = path(".claude").join("tasks");
    if tasks.exists() {
        let mut latest: Option<(String, PathBuf, std::time::SystemTime)> = None;
        for d in read_dir_sorted(&tasks.to_string_lossy()) {
            let file = tasks.join(&d).join("status.md");
            if let Ok(t) = std::fs::metadata(&file).and_then(|m| m.modified()) {
                if latest.as_ref().is_none_or(|l| t > l.2) {
                    latest = Some((d, file, t));
                }
            }
        }
        if let Some((d, file, _)) = latest {
            let text = env::read_text(&file).replace("\r\n", "\n").replace('\r', "\n");
            let gate = Re::new(r"^gate:\s*(.+)$", "im").captures(&text).and_then(|c| c[1].clone()).unwrap_or_else(|| "?".into());
            out.push(format!("program: {d} | gate: {gate} | resume: ORCHESTRATE resume {d}"));
        }
    }
    // STATUS.md is the one state file; a repo that has not moved yet names its old files
    const MAX_STATUS: usize = 40;
    let worker = has(".claude/owns.txt");
    let mut status: Vec<String> = Vec::new();
    if !worker && has("STATUS.md") {
        let text = env::read_text(&path("STATUS.md"));
        let all: Vec<&str> = text.trim_end_matches(js::is_ws).split('\n').map(|l| l.strip_suffix('\r').unwrap_or(l)).collect();
        status.push("STATUS.md:".into());
        status.extend(all.iter().take(MAX_STATUS).map(|l| l.to_string()));
        if all.len() > MAX_STATUS {
            status.push(format!("(STATUS.md has {} lines; {MAX_STATUS} shown. Cut it to about 30.)", all.len()));
        }
    } else if !worker {
        let read: Vec<&str> = ["HANDOFF.md", "pending_work"].into_iter().filter(|f| has(f)).collect();
        if !read.is_empty() {
            out.push(format!("read first: {} (no STATUS.md yet)", read.join(", ")));
        }
    }
    if !worker && in_repo {
        out.push(format!("before you change code: load foreman:{skill}; add foreman:enterprise-core for money, permissions or data. Read only the docs the task needs.{}", if status.is_empty() { "" } else { " Never re-ask a point under Decided; finish open items that belong to the task." }));
    }
    let ag = agents_line(&cfg);
    if !ag.is_empty() {
        safety.push(ag);
    }
    if worker {
        safety.push("worker session: edit only files in .claude/owns.txt; questions go to questions.md".into());
    }
    let (shell, shell_env) = os::setup();
    if !shell.is_empty() {
        safety.push(shell);
    }
    os::write_env(&shell_env);
    out.truncate(5);
    let room = 5 - out.len();
    let text =
        safety.into_iter().chain(out).chain(notes.into_iter().take(room)).chain(status).collect::<Vec<_>>().join("\n") + "\n";
    Session { text, background }
}
