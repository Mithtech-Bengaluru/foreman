//! Where things are, and the small file and git helpers of kit/lib/common.mjs.
use crate::js;
use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::time::{SystemTime, UNIX_EPOCH};

pub fn var(name: &str) -> Option<String> {
    std::env::var(name).ok().filter(|v| !v.is_empty())
}
/// `FOREMAN_x`, or `MITHTECH_x` for one more release.
pub fn foreman(name: &str) -> Option<String> {
    std::env::var(format!("FOREMAN_{name}"))
        .ok()
        .or_else(|| std::env::var(format!("MITHTECH_{name}")).ok())
        .filter(|v| !v.is_empty())
}
pub fn home() -> String {
    var(if cfg!(windows) { "USERPROFILE" } else { "HOME" }).unwrap_or_else(|| "/".into())
}
pub fn claude_dir() -> PathBuf {
    var("CLAUDE_CONFIG_DIR").map(PathBuf::from).unwrap_or_else(|| Path::new(&home()).join(".claude"))
}
/// True when the local config is there and cannot be read: its protected sites are then unknown.
pub fn local_config_broken() -> bool {
    std::fs::read(claude_dir().join("foreman.local.json")).is_ok_and(|b| {
        let text = String::from_utf8_lossy(&b);
        parse(&text).is_none() && !is_json(&text)
    })
}
pub fn local_config() -> Value {
    let dir = claude_dir();
    read_json(&dir.join("foreman.local.json"))
        .filter(|v| !v.is_null())
        .or_else(|| read_json(&dir.join("mithtech-kit.local.json")))
        .unwrap_or_else(|| json!({}))
}

/// The kit folder whose rules apply: the plugin Claude Code runs, else the installed clone.
pub fn kit_dir() -> Option<PathBuf> {
    var("CLAUDE_PLUGIN_ROOT").map(PathBuf::from).or_else(|| {
        let p = local_config().get("kitPath")?.as_str()?.to_string();
        Some(Path::new(&p).join("kit"))
    })
}
pub fn kit_file(name: &str, built_in: &str) -> String {
    kit_dir().and_then(|k| std::fs::read_to_string(k.join(name)).ok()).unwrap_or_else(|| built_in.to_string())
}
/// guard-rules.json. An unreadable or broken file falls back to the rules built in: never to no rules.
pub fn rules() -> Value {
    const BUILT_IN: &str = include_str!("../../../../kit/hooks/guard-rules.json");
    parse(&kit_file("hooks/guard-rules.json", BUILT_IN)).unwrap_or_else(|| parse(BUILT_IN).unwrap_or_default())
}
pub fn routing() -> Option<Value> {
    parse(&kit_file("routing.json", include_str!("../../../../kit/routing.json")))
}
pub fn kit_version() -> String {
    js::trim(&kit_file("VERSION", include_str!("../../../../kit/VERSION"))).to_string()
}

/// JSON.parse. serde_json refuses a lone surrogate escape that JavaScript accepts, so those become U+FFFD.
pub fn parse(text: &str) -> Option<Value> {
    serde_json::from_str(text).ok().or_else(|| {
        let lone =
            regex::Regex::new(r"\\\\|\\u[dD][89abAB][0-9a-fA-F]{2}\\u[dD][c-fC-F][0-9a-fA-F]{2}|\\u[dD][89a-fA-F][0-9a-fA-F]{2}")
                .ok()?;
        let fixed =
            lone.replace_all(text, |c: &regex::Captures| if c[0].len() == 6 { "\\ufffd".to_string() } else { c[0].to_string() });
        serde_json::from_str(&fixed).ok()
    })
}
/// Well-formed JSON by the grammar alone. serde_json refuses some that JavaScript reads (1e400, nesting past 128).
pub fn is_json(text: &str) -> bool {
    serde_json::from_str::<serde::de::IgnoredAny>(text).is_ok()
}
pub fn read_text(p: &Path) -> String {
    std::fs::read(p).map(|b| String::from_utf8_lossy(&b).into_owned()).unwrap_or_default()
}
pub fn read_json(p: &Path) -> Option<Value> {
    std::fs::read(p).ok().and_then(|b| parse(&String::from_utf8_lossy(&b)))
}
pub fn write_json(p: &Path, data: &Value) {
    if let Some(d) = p.parent() {
        let _ = std::fs::create_dir_all(d);
    }
    if let Ok(t) = serde_json::to_string_pretty(data) {
        let _ = std::fs::write(p, t + "\n");
    }
}
pub fn exists(p: &str) -> bool {
    Path::new(p).exists()
}
/// The non-empty, trimmed lines of a list file that are not comments.
pub fn list_lines(p: &Path) -> Vec<String> {
    read_text(p).split('\n').map(|l| js::trim(l).to_string()).filter(|l| !l.is_empty() && !l.starts_with('#')).collect()
}
/// `git -C dir …`: the trimmed standard output, empty when git fails to start.
pub fn git(dir: &str, args: &[&str]) -> String {
    Command::new("git")
        .args(["-C", dir])
        .args(args)
        .stdin(Stdio::null())
        .output()
        .map(|o| js::trim(&String::from_utf8_lossy(&o.stdout)).to_string())
        .unwrap_or_default()
}
/// Minimal glob to regex: `**`, `*`, `?` and `{a,b}`.
pub fn glob_to_regex(glob: &str) -> Option<regex::Regex> {
    let g = js::norm(js::trim(glob));
    let g: Vec<char> = g.strip_prefix("./").unwrap_or(&g).chars().collect();
    let esc = |s: &str| regex::escape(s);
    let mut re = String::new();
    let mut i = 0;
    while i < g.len() {
        match g[i] {
            '*' if g.get(i + 1) == Some(&'*') => {
                re += "(?s:.*)";
                i += 1;
                if g.get(i + 1) == Some(&'/') {
                    i += 1;
                }
            }
            '*' => re += "[^/]*",
            '?' => re += "[^/]",
            '{' if g[i..].contains(&'}') => {
                let end = i + g[i..].iter().position(|c| *c == '}').unwrap_or(0);
                let inner: String = g[i + 1..end].iter().collect();
                re += &format!("({})", inner.split(',').map(esc).collect::<Vec<_>>().join("|"));
                i = end;
            }
            c => re += &esc(&c.to_string()),
        }
        i += 1;
    }
    if g.last() == Some(&'/') {
        re += "(?s:.*)";
    }
    regex::Regex::new(&format!("^{re}$")).ok()
}
pub fn glob(pattern: &str, path: &str) -> bool {
    glob_to_regex(pattern).map(|r| r.is_match(path)).unwrap_or_else(|| {
        js::set_unsure();
        true
    })
}
pub fn find_up(start: &str, rel: &str) -> Option<String> {
    let mut d = js::resolve(start, "");
    loop {
        let p = js::resolve(&d, rel);
        if exists(&p) {
            return Some(p);
        }
        let up = js::dirname(&d);
        if up == d {
            return None;
        }
        d = up;
    }
}

pub fn now_ms() -> i64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as i64).unwrap_or(0)
}
// days since 1970 <-> calendar date (Howard Hinnant's algorithms)
fn days_from_civil(y: i64, m: i64, d: i64) -> i64 {
    let y = if m <= 2 { y - 1 } else { y };
    let era = y.div_euclid(400);
    let yoe = y - era * 400;
    let doy = (153 * ((m + 9) % 12) + 2) / 5 + d - 1;
    era * 146097 + yoe * 365 + yoe / 4 - yoe / 100 + doy - 719468
}
/// `new Date().toISOString()`
pub fn iso(ms: i64) -> String {
    let (days, rest) = (ms.div_euclid(86_400_000), ms.rem_euclid(86_400_000));
    let z = days + 719468;
    let era = z.div_euclid(146097);
    let doe = z - era * 146097;
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let (d, m) = (doy - (153 * mp + 2) / 5 + 1, if mp < 10 { mp + 3 } else { mp - 9 });
    let y = yoe + era * 400 + i64::from(m <= 2);
    format!("{y:04}-{m:02}-{d:02}T{:02}:{:02}:{:02}.{:03}Z", rest / 3_600_000, rest / 60_000 % 60, rest / 1000 % 60, rest % 1000)
}
/// `Date.parse` for the ISO form the kit writes. Another form: Node decides.
pub fn parse_iso(s: &str) -> Option<i64> {
    let re = regex::Regex::new(r"^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(?:\.(\d{1,3}))?(Z|[+-]\d\d:\d\d)$").ok()?;
    let c = re.captures(s)?;
    let n = |i: usize| c.get(i).map_or(0, |m| m.as_str().parse::<i64>().unwrap_or(0));
    let frac = c.get(7).map_or(0, |m| format!("{:0<3}", m.as_str()).parse().unwrap_or(0));
    let z = &c[8];
    let off = if z == "Z" {
        0
    } else {
        let m = z[1..3].parse::<i64>().ok()? * 60 + z[4..].parse::<i64>().ok()?;
        if z.starts_with('-') {
            -m
        } else {
            m
        }
    };
    Some((days_from_civil(n(1), n(2), n(3)) * 86400 + n(4) * 3600 + (n(5) - off) * 60 + n(6)) * 1000 + frac)
}
