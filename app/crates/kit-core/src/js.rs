//! JavaScript behaviour the Node hooks rely on: regexes, white space, truthiness, path.resolve.
use serde_json::Value;
use std::cell::RefCell;
use std::collections::HashMap;
use std::rc::Rc;
use std::sync::atomic::{AtomicBool, Ordering};

static UNSURE: AtomicBool = AtomicBool::new(false);
/// True once something could not be mirrored; the caller then lets Node decide.
pub fn unsure() -> bool {
    UNSURE.load(Ordering::Relaxed)
}
pub fn set_unsure() {
    UNSURE.store(true, Ordering::Relaxed);
}

/// The characters of JavaScript's `\s`.
const WS: &str = r"\t\n\x0B\x0C\r \u{A0}\u{1680}\u{2000}-\u{200A}\u{2028}\u{2029}\u{202F}\u{205F}\u{3000}\u{FEFF}";
pub fn is_ws(c: char) -> bool {
    matches!(
        c,
        '\t' | '\n' | '\x0B' | '\x0C' | '\r' | ' ' | '\u{A0}' | '\u{1680}' | '\u{2000}'
            ..='\u{200A}' | '\u{2028}' | '\u{2029}' | '\u{202F}' | '\u{205F}' | '\u{3000}' | '\u{FEFF}'
    )
}
pub fn trim(s: &str) -> &str {
    s.trim_matches(is_ws)
}
pub fn words(s: &str) -> Vec<String> {
    s.split(is_ws).filter(|w| !w.is_empty()).map(String::from).collect()
}

/// JavaScript `slice(0, n)`, which counts UTF-16 units.
pub fn slice(s: &str, n: usize) -> &str {
    let mut used = 0;
    for (i, c) in s.char_indices() {
        used += c.len_utf16();
        if used > n {
            return &s[..i];
        }
    }
    s
}

pub fn truthy(v: Option<&Value>) -> bool {
    match v {
        None | Some(Value::Null) => false,
        Some(Value::Bool(b)) => *b,
        Some(Value::Number(n)) => n.as_f64() != Some(0.0),
        Some(Value::String(s)) => !s.is_empty(),
        Some(_) => true,
    }
}
/// JavaScript `String(v)`.
pub fn string(v: &Value) -> String {
    match v {
        Value::String(s) => s.clone(),
        Value::Array(a) => a.iter().map(|x| if x.is_null() { String::new() } else { string(x) }).collect::<Vec<_>>().join(","),
        Value::Object(_) => "[object Object]".into(),
        other => other.to_string(),
    }
}
/// `String(o.a || o.b || … || '')`
pub fn first(o: &Value, keys: &[&str]) -> String {
    keys.iter().map(|k| o.get(k)).find(|v| truthy(*v)).flatten().map(string).unwrap_or_default()
}

/// A JavaScript regex source in the syntax of the Rust crates, with the same ASCII `\w \d \b`.
fn translate(src: &str, lookaround_boundary: bool) -> String {
    const W: &str = "A-Za-z0-9_";
    let mut out = String::with_capacity(src.len() * 2);
    let mut chars = src.chars().peekable();
    let mut class = false;
    while let Some(c) = chars.next() {
        match c {
            '\\' => match chars.next() {
                Some('w') => out += &if class { W.into() } else { format!("[{W}]") },
                Some('W') => out += &format!("[^{W}]"),
                Some('d') => out += if class { "0-9" } else { "[0-9]" },
                Some('D') => out += "[^0-9]",
                Some('s') => out += &if class { WS.into() } else { format!("[{WS}]") },
                Some('S') => out += &format!("[^{WS}]"),
                Some('b') if !class => {
                    out += &if lookaround_boundary {
                        format!("(?:(?<=[{W}])(?![{W}])|(?<![{W}])(?=[{W}]))")
                    } else {
                        r"(?-u:\b)".into()
                    }
                }
                Some('b') => out += r"\x08",
                Some('/') => out.push('/'),
                Some(o) => {
                    out.push('\\');
                    out.push(o);
                }
                None => out.push('\\'),
            },
            '[' if !class => {
                class = true;
                out.push('[');
                if chars.peek() == Some(&'^') {
                    out.push(chars.next().unwrap());
                }
            }
            '[' | '&' | '~' if class => {
                out.push('\\');
                out.push(c);
            }
            ']' if class => {
                class = false;
                out.push(']');
            }
            '.' if !class => out += r"[^\n\r\u{2028}\u{2029}]",
            _ => out.push(c),
        }
    }
    out
}

/// A compiled JavaScript regex: the linear engine where it can, fancy-regex for look-arounds and back-references.
pub enum Re {
    Plain(regex::Regex, bool),
    Fancy(fancy_regex::Regex, bool),
    Broken,
}
impl Re {
    /// `flags` holds `i` and `m` as in JavaScript. One hook run asks for the same rule more than once: compile it once.
    pub fn new(src: &str, flags: &str) -> Rc<Re> {
        thread_local!(static SEEN: RefCell<HashMap<String, Rc<Re>>> = RefCell::default());
        SEEN.with(|seen| {
            seen.borrow_mut().entry(format!("{flags}/{src}")).or_insert_with(|| Rc::new(Re::compile(src, flags))).clone()
        })
    }
    fn compile(src: &str, flags: &str) -> Re {
        let i = flags.contains('i');
        let pre = if flags.is_empty() { String::new() } else { format!("(?{flags})") };
        if let Ok(r) = regex::Regex::new(&format!("{pre}{}", translate(src, false))) {
            return Re::Plain(r, i);
        }
        match fancy_regex::RegexBuilder::new(&format!("{pre}{}", translate(src, true))).backtrack_limit(20_000_000).build() {
            Ok(r) => Re::Fancy(r, i),
            Err(_) => {
                set_unsure();
                Re::Broken
            }
        }
    }
    pub fn test(&self, s: &str) -> bool {
        match self {
            Re::Plain(r, i) => r.is_match(&fold(s, *i)),
            Re::Fancy(r, i) => r.is_match(&fold(s, *i)).unwrap_or_else(|_| {
                set_unsure();
                true
            }),
            Re::Broken => false,
        }
    }
    /// Groups of the first match (group 0 first); case is kept.
    pub fn captures(&self, s: &str) -> Option<Vec<Option<String>>> {
        match self {
            Re::Plain(r, _) => r.captures(s).map(|c| c.iter().map(|m| m.map(|m| m.as_str().to_string())).collect()),
            Re::Fancy(r, _) => match r.captures(s) {
                Ok(c) => c.map(|c| c.iter().map(|m| m.map(|m| m.as_str().to_string())).collect()),
                Err(_) => {
                    set_unsure();
                    None
                }
            },
            Re::Broken => None,
        }
    }
    /// `s.replace(/…/g, with)` with a literal replacement.
    pub fn replace_all(&self, s: &str, with: &str) -> String {
        match self {
            Re::Plain(r, _) => r.replace_all(s, regex::NoExpand(with)).into_owned(),
            Re::Fancy(r, _) => {
                let (mut out, mut last) = (String::new(), 0);
                for m in r.find_iter(s) {
                    let Ok(m) = m else {
                        set_unsure();
                        break;
                    };
                    out += &s[last..m.start()];
                    out += with;
                    last = m.end();
                }
                out + &s[last..]
            }
            Re::Broken => s.to_string(),
        }
    }
    pub fn split<'a>(&self, s: &'a str) -> Vec<&'a str> {
        match self {
            Re::Plain(r, _) => r.split(s).collect(),
            _ => vec![s],
        }
    }
}
/// JavaScript's `i` flag (without `u`) never folds these two into ASCII letters; the Rust crates do.
fn fold(s: &str, i: bool) -> std::borrow::Cow<'_, str> {
    if i && s.contains(['\u{17F}', '\u{212A}']) {
        s.replace(['\u{17F}', '\u{212A}'], "\u{FFFD}").into()
    } else {
        s.into()
    }
}
/// `new RegExp(src, 'i').test(s)`
pub fn has_i(src: &str, s: &str) -> bool {
    Re::new(src, "i").test(s)
}
/// `/src/.test(s)`
pub fn has(src: &str, s: &str) -> bool {
    Re::new(src, "").test(s)
}
pub fn escape(s: &str) -> String {
    s.chars().flat_map(|c| if ".*+?^${}()|[]\\".contains(c) { vec!['\\', c] } else { vec![c] }).collect()
}

const WIN: bool = cfg!(windows);
fn sep(c: char) -> bool {
    c == '/' || (WIN && c == '\\')
}
/// The root of a path (`/`, `C:/`, `//server/share/`), and what follows it. Empty root: relative.
fn split_root(p: &str) -> (String, &str) {
    let b = p.as_bytes();
    if WIN {
        if b.len() >= 2 && b[0].is_ascii_alphabetic() && b[1] == b':' {
            let rest = &p[2..];
            return if rest.starts_with(sep) { (format!("{}/", &p[..2]), &rest[1..]) } else { (p[..2].to_string(), rest) };
        }
        if b.len() >= 2 && sep(b[0] as char) && sep(b[1] as char) {
            let mut it = p[2..].splitn(3, sep);
            if let (Some(server), Some(share)) = (it.next(), it.next()) {
                if !server.is_empty() && !share.is_empty() {
                    return (format!("//{server}/{share}/"), it.next().unwrap_or(""));
                }
            }
        }
    }
    if p.starts_with(sep) {
        ("/".into(), &p[1..])
    } else {
        (String::new(), p)
    }
}
/// `path.resolve(base, p)`, always with `/` on Windows.
pub fn resolve(base: &str, p: &str) -> String {
    let cwd = std::env::current_dir().map(|d| d.to_string_lossy().into_owned()).unwrap_or_else(|_| "/".into());
    let (mut root, mut parts): (String, Vec<String>) = (String::new(), Vec::new());
    for seg in [cwd.as_str(), base, p] {
        let (r, rest) = split_root(seg);
        if r.ends_with('/') {
            // a rooted path without a drive (Windows `\x`) keeps the drive before it
            root = if WIN && r == "/" && root.len() >= 2 { root } else { r };
            parts.clear();
        } else if !r.is_empty() && !root.to_ascii_lowercase().starts_with(&r.to_ascii_lowercase()) {
            root = format!("{r}/");
            parts.clear();
        }
        for s in rest.split(sep) {
            match s {
                "" | "." => {}
                ".." => {
                    parts.pop();
                }
                s => parts.push(s.to_string()),
            }
        }
    }
    format!("{root}{}", parts.join("/"))
}
/// `path.dirname`
pub fn dirname(p: &str) -> String {
    let (root, rest) = split_root(p);
    let rest = rest.trim_end_matches(sep);
    match rest.rfind(sep) {
        Some(i) => format!("{root}{}", &rest[..i]),
        None if root.is_empty() => ".".into(),
        None => root,
    }
}
/// `path.basename`
pub fn basename(p: &str) -> String {
    let (_, rest) = split_root(p);
    let rest = rest.trim_end_matches(sep);
    rest.rsplit(sep).next().unwrap_or("").to_string()
}
pub fn norm(p: &str) -> String {
    p.replace('\\', "/")
}
