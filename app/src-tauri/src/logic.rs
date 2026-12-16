//! Logic without a window: what the kit scripts print, the app's own settings and the search path.

use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};

/// The app's own settings. Everything about the kit stays in the kit's local config.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct Settings {
    pub kit_path: Option<PathBuf>,
    pub tray: bool,
    /// Closing the window keeps the app in the tray.
    pub keep_running: bool,
    pub width: f64,
    pub height: f64,
}

impl Default for Settings {
    fn default() -> Self {
        Self { kit_path: None, tray: true, keep_running: true, width: 1280.0, height: 860.0 }
    }
}

impl Settings {
    pub fn load(file: &Path) -> Self {
        std::fs::read_to_string(file).ok().and_then(|s| serde_json::from_str(&s).ok()).unwrap_or_default()
    }

    pub fn save(&self, file: &Path) -> std::io::Result<()> {
        if let Some(dir) = file.parent() {
            std::fs::create_dir_all(dir)?;
        }
        std::fs::write(file, serde_json::to_string_pretty(self)?)
    }

    /// The kit folder to start Foreman from, when it is still there.
    pub fn usable_kit(&self) -> Option<&Path> {
        self.kit_path.as_deref().filter(|d| d.join("kit").join("foreman.mjs").is_file())
    }
}

/// The address Foreman prints when it listens: `http://127.0.0.1:<port>/?k=<key>`.
pub fn foreman_url(line: &str) -> Option<String> {
    let start = line.find("http://127.0.0.1:")?;
    let url = line[start..].split_whitespace().next()?;
    let (port, key) = url["http://127.0.0.1:".len()..].split_once("/?k=")?;
    let port: u16 = port.parse().ok()?;
    let key_ok = !key.is_empty() && key.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_');
    (port > 0 && key_ok).then(|| url.to_string())
}

/// One `@kit {json}` line of `install.mjs --from-app`; other lines are plain output.
pub fn kit_event(line: &str) -> Option<serde_json::Value> {
    serde_json::from_str(line.strip_prefix("@kit ")?).ok()
}

#[derive(Debug, Deserialize)]
pub struct Program {
    pub slug: String,
    #[serde(default)]
    pub waiting: Vec<String>,
    #[serde(default)]
    pub questions: u32,
    #[serde(default)]
    pub gate: Option<String>,
}

#[derive(Debug, Deserialize)]
struct Pending {
    programs: Vec<Program>,
}

/// What the tray shows: the badge number and one line per kind.
#[derive(Debug, Default, PartialEq)]
pub struct Waiting {
    pub count: u32,
    pub lines: Vec<String>,
}

fn counted(n: u32, one: &str) -> String {
    format!("{n} {one}{}", if n == 1 { "" } else { "s" })
}

/// A name and how many of it one program has.
type Kind = (&'static str, fn(&Program) -> u32);

/// Reads `programs.mjs pending --json`.
pub fn waiting(json: &str) -> Result<Waiting, String> {
    let p: Pending = serde_json::from_str(json.trim()).map_err(|e| e.to_string())?;
    let kinds: [Kind; 3] = [
        ("approval", |p| p.waiting.len() as u32),
        ("question", |p| p.questions),
        ("failed gate", |p| u32::from(p.gate.as_deref() == Some("failed"))),
    ];
    let mut out = Waiting::default();
    for (name, of) in kinds {
        let n: u32 = p.programs.iter().map(of).sum();
        if n > 0 {
            let who: Vec<&str> = p.programs.iter().filter(|x| of(x) > 0).map(|x| x.slug.as_str()).collect();
            out.count += n;
            out.lines.push(format!("{} ({})", counted(n, name), who.join(", ")));
        }
    }
    Ok(out)
}

/// A window opened from the Finder or a desktop menu has a short PATH; the kit needs `claude`, `git` and `node`.
pub fn merge_path(current: &str, login: &str, home: &Path) -> String {
    let usual = [".local/bin", ".claude/local", ".npm-global/bin", ".volta/bin", ".bun/bin", ".cargo/bin"];
    let mut dirs: Vec<PathBuf> = Vec::new();
    let all = std::env::split_paths(login)
        .chain(std::env::split_paths(current))
        .chain(usual.iter().map(|d| home.join(d)))
        .chain(["/opt/homebrew/bin", "/usr/local/bin", "/usr/bin", "/bin"].map(PathBuf::from));
    for d in all {
        if !d.as_os_str().is_empty() && !dirs.contains(&d) {
            dirs.push(d);
        }
    }
    std::env::join_paths(dirs).map(|p| p.to_string_lossy().into_owned()).unwrap_or_else(|_| current.to_string())
}

/// True when version `a` is newer than `b` (`major.minor.patch`).
pub fn newer(a: &str, b: &str) -> bool {
    let parts = |v: &str| v.trim().split('.').map(|x| x.parse::<u32>().unwrap_or(0)).collect::<Vec<_>>();
    parts(a) > parts(b)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_foreman_address() {
        let line = "Foreman 2.6.1 is open at http://127.0.0.1:51234/?k=Ab-_9";
        assert_eq!(foreman_url(line).as_deref(), Some("http://127.0.0.1:51234/?k=Ab-_9"));
        assert_eq!(foreman_url("open at http://127.0.0.1:0/?k=abc"), None);
        assert_eq!(foreman_url("open at http://evil.example:80/?k=abc"), None);
        assert_eq!(foreman_url("Keep this window open."), None);
    }

    #[test]
    fn reads_only_kit_events() {
        assert_eq!(kit_event(r#"@kit {"type":"done","ok":true}"#).unwrap()["ok"], true);
        assert!(kit_event("plugin installed").is_none());
        assert!(kit_event("@kit not json").is_none());
    }

    #[test]
    fn counts_what_waits() {
        let json = r#"{"programs":[
            {"slug":"kit-app","repo":"/a","waiting":["G1/x","G2/y"],"questions":0,"gate":"passed"},
            {"slug":"tonaldepth","repo":"/b","waiting":[],"questions":1,"gate":"failed"}]}"#;
        let w = waiting(json).unwrap();
        assert_eq!(w.count, 4);
        assert_eq!(w.lines, ["2 approvals (kit-app)", "1 question (tonaldepth)", "1 failed gate (tonaldepth)"]);
        assert_eq!(waiting(r#"{"programs":[]}"#).unwrap(), Waiting::default());
        assert!(waiting("| Program |").is_err());
    }

    #[test]
    fn keeps_settings_and_finds_the_kit() {
        let dir = std::env::temp_dir().join(format!("shell-settings-{}", std::process::id()));
        let file = dir.join("app.json");
        assert_eq!(Settings::load(&file), Settings::default());
        let mut s = Settings { kit_path: Some(dir.clone()), tray: false, keep_running: false, width: 900.0, height: 700.0 };
        s.save(&file).unwrap();
        assert_eq!(Settings::load(&file), s);
        assert_eq!(s.usable_kit(), None);
        std::fs::create_dir_all(dir.join("kit")).unwrap();
        std::fs::write(dir.join("kit").join("foreman.mjs"), "").unwrap();
        assert_eq!(s.usable_kit(), Some(dir.as_path()));
        s.kit_path = None;
        assert_eq!(s.usable_kit(), None);
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn builds_the_search_path() {
        let p = merge_path("/usr/bin:/bin", "/custom/bin:/usr/bin", Path::new("/h"));
        let dirs: Vec<&str> = p.split(':').collect();
        #[cfg(unix)]
        {
            assert_eq!(&dirs[..3], ["/custom/bin", "/usr/bin", "/bin"]);
            assert!(dirs.contains(&"/h/.local/bin"));
            assert_eq!(dirs.iter().filter(|d| **d == "/usr/bin").count(), 1);
        }
    }

    #[test]
    fn compares_versions() {
        assert!(newer("2.6.10", "2.6.9"));
        assert!(!newer("2.6.1", "2.6.1"));
        assert!(!newer("2.6.1", "2.7.0"));
    }
}
