//! PreToolUse guard: port of kit/lib/guard.mjs and kit/lib/site.mjs.
use crate::env::{self, git};
use crate::js::{self, basename, dirname, has, has_i, norm, resolve, Re};
use serde_json::Value;
use std::path::Path;

#[derive(Debug, Clone, PartialEq)]
pub enum Kind {
    Deny,
    Ask,
    Allow,
}
#[derive(Debug, Clone)]
pub struct Decision {
    pub kind: Kind,
    pub reason: String,
}
fn deny(why: impl AsRef<str>) -> Decision {
    Decision {
        kind: Kind::Deny,
        reason: format!("Foreman: {}. If this block is wrong, tell the user and wait; do not work around it.", why.as_ref()),
    }
}
fn ask(why: impl AsRef<str>) -> Decision {
    Decision {
        kind: Kind::Ask,
        reason: format!("Foreman: {}. If this block is wrong, tell the user and wait; do not work around it.", why.as_ref()),
    }
}
fn allow(why: impl AsRef<str>) -> Decision {
    Decision { kind: Kind::Allow, reason: format!("Foreman: {}.", why.as_ref()) }
}

fn str_of<'a>(v: &'a Value, key: &str) -> &'a str {
    v.get(key).and_then(Value::as_str).unwrap_or("")
}
fn list<'a>(v: &'a Value, key: &str) -> Vec<&'a str> {
    v.get(key).and_then(Value::as_array).map(|a| a.iter().filter_map(Value::as_str).collect()).unwrap_or_default()
}
fn entries<'a>(v: &'a Value, key: &str) -> &'a [Value] {
    v.get(key).and_then(Value::as_array).map(Vec::as_slice).unwrap_or(&[])
}

struct Guard {
    rules: Value,
    cfg: Value,
}
/// One simple command and the folder it runs in.
struct Cmd {
    w: Vec<String>,
    dir: String,
    /// NAME=value set earlier on the same command line (plain values only)
    vars: Vars,
    /// texts that a shell started here runs (bash -c "…")
    runs: Vec<String>,
}
/// `git -C dir …` with its exit status: None when git fails.
fn git_ok(dir: &str, args: &[&str]) -> Option<String> {
    let o = std::process::Command::new("git").args(["-C", dir]).args(args).stdin(std::process::Stdio::null()).output().ok()?;
    o.status.success().then(|| js::trim(&String::from_utf8_lossy(&o.stdout)).to_string())
}
struct GitCall<'a> {
    sub: &'a str,
    args: &'a [String],
    dir: String,
}

const SITE_WRITES: &[&str] = &[
    "execute",
    "console",
    "mariadb",
    "postgres",
    "set-config",
    "set-admin-password",
    "install-app",
    "uninstall-app",
    "remove-from-installed-apps",
    "run-patch",
    "import-doc",
    "data-import",
    "clear-cache",
    "clear-website-cache",
    "reload-doc",
    "reload-doctype",
    "partial-restore",
    "trim-database",
    "trim-tables",
    "run-tests",
    "run-ui-tests",
    "migrate",
    "reinstall",
    "restore",
    "drop-site",
];
const FILE_VERBS: &[&str] = &[
    "rm", "mv", "cp", "truncate", "chmod", "chown", "tar", "rsync", "mysql", "mariadb", "psql", "mysqldump", "tee", "dd", "ln",
    "unlink", "rmdir", "shred",
];
const READERS: &[&str] = &[
    "cat", "less", "more", "head", "tail", "bat", "nl", "strings", "xxd", "od", "grep", "egrep", "fgrep", "rg", "ag", "awk",
    "sed", "cp", "scp", "rsync", "source", ".", "base64", "open", "code", "jq", "yq", "cut", "sort", "diff", "vi", "vim", "nano", "tac", "rev", "paste", "column", "fold", "comm", "join",
];
const PATTERN_FIRST: &[&str] = &["grep", "egrep", "fgrep", "rg", "ag", "awk", "sed", "jq", "yq"];
/// commands that run the command after them: one-letter options that take a value, then how many plain words come first
const WRAPPERS: &[(&str, &str, usize)] = &[
    ("sudo", "ugphCDRrtTU", 0),
    ("doas", "uC", 0),
    ("env", "uC", 0),
    ("command", "", 0),
    ("builtin", "", 0),
    ("noglob", "", 0),
    ("time", "", 0),
    ("nohup", "", 0),
    ("setsid", "", 0),
    ("exec", "a", 0),
    ("nice", "n", 0),
    ("ionice", "cnp", 0),
    ("stdbuf", "ioe", 0),
    ("timeout", "sk", 1),
    ("gtimeout", "sk", 1),
    ("lockf", "t", 1),
    ("flock", "wE", 1),
    ("caffeinate", "tw", 0),
    ("xargs", "nIPLsEdJRS", 0),
];
const LONG_VALUE: &[&str] =
    &["--user", "--group", "--unset", "--chdir", "--signal", "--kill-after", "--adjustment", "--max-args", "--max-procs"];
const KEYWORDS: &[&str] = &["then", "do", "else", "elif", "if", "while", "until", "!"];
const SPLIT: &str = r"&&|\|\||[;&|\n()`{}]|\$\(";
/// text just before a string or a here-doc that a shell will run
const SHELL_ARG: &str = r"(^|[\s;&|({/])(sh|bash|zsh|dash|fish)\s+(-\w+\s+)*-\w*c\s+$|(^|[\s;&|({])eval\s+$";
const SHELL_IN: &str = r"(^|[\s;&|({/])(sh|bash|zsh|dash|fish)(\s+-\S+)*\s*$";
const MARK: char = '\u{1}';

fn wordish(c: char) -> bool {
    c.is_ascii_alphanumeric() || c == '_'
}
fn ends(re: &str, out: &str) -> bool {
    let from = out.char_indices().rev().nth(199).map_or(0, |(i, _)| i);
    has(re, &out[from..])
}
/// Reads shell text the way a shell does: see scan() in guard.mjs. subs: each $(command); nested: text that a shell runs.
#[derive(Default)]
struct Scan {
    subs: Vec<String>,
    nested: Vec<String>,
}
impl Scan {
    fn word(&mut self, v: &str, run: String, out: &mut String) {
        if ends(SHELL_ARG, out) {
            self.nested.push(run);
            out.push(MARK);
            out.push_str(&(self.nested.len() - 1).to_string());
        } else if v.is_empty() || v.contains(js::is_ws) {
            out.push_str("''");
        } else {
            // a one-word string stays a word, but its ; | & ( ) are text, not operators
            out.push_str(&v.replace([';', '&', '|', '(', ')', '`', '{', '}'], "_"));
        }
    }
    /// $(…), `…` and ${…} at s[i]: the replacement and the next index
    fn dollar(&mut self, s: &[char], i: usize, depth: usize) -> Option<(String, usize)> {
        let next = s.get(i + 1).copied();
        if s[i] == '$' && next == Some('(') {
            let (o, j) = self.code(s, i + 2, true, depth + 1);
            self.subs.push(o);
            return Some(("$_".into(), j));
        }
        if s[i] == '`' {
            let mut j = i + 1;
            while j < s.len() && s[j] != '`' {
                j += if s[j] == '\\' { 2 } else { 1 };
            }
            if j >= s.len() {
                return None;
            }
            let text: Vec<char> = s[i + 1..j].iter().collect::<String>().replace("\\`", "`").chars().collect();
            let o = self.code(&text, 0, false, depth + 1).0;
            self.subs.push(o);
            return Some(("$_".into(), j + 1));
        }
        if s[i] == '$' && next == Some('{') {
            let mut j = i + 2;
            while j < s.len() && wordish(s[j]) {
                j += 1;
            }
            if j > i + 2 && s.get(j) == Some(&'}') {
                return Some((format!("${}", s[i + 2..j].iter().collect::<String>()), j + 1));
            }
            if depth > 20 {
                self.subs.push(s[j..].iter().collect());
                return Some(("$_".into(), s.len()));
            }
            while j < s.len() && s[j] != '}' {
                j = if s[j] == '\\' { j + 2 } else { self.dollar(s, j, depth + 1).map_or(j + 1, |d| d.1) };
            }
            if j >= s.len() {
                self.subs.push(s[i + 2..].iter().collect()); // never closed: read it as commands
            }
            return Some(("$_".into(), j + 1));
        }
        None
    }
    /// text in double quotes, or (close false) the body of an unquoted here-doc. None: never closed
    fn quoted(&mut self, s: &[char], mut i: usize, close: bool, depth: usize) -> Option<(String, usize)> {
        let mut v = String::new();
        while i < s.len() {
            if s[i] == '\\' {
                if s.get(i + 1) != Some(&'\n') {
                    v.extend(&s[i..(i + 2).min(s.len())]);
                }
                i += 2;
                continue;
            }
            if close && s[i] == '"' {
                return Some((v, i + 1));
            }
            if let Some((o, j)) = self.dollar(s, i, depth) {
                v.push_str(&o);
                i = j;
            } else {
                v.push(s[i]);
                i += 1;
            }
        }
        (!close).then_some((v, i))
    }
    /// commands, up to the ) that ends a $( when sub is true
    fn code(&mut self, s: &[char], mut i: usize, sub: bool, depth: usize) -> (String, usize) {
        let rest = |i: usize| s[i.min(s.len())..].iter().collect::<String>();
        if depth > 20 {
            return (rest(i), s.len());
        }
        struct Doc {
            tag: String,
            strip: bool,
            plain: bool,
            at: Option<usize>,
        }
        let (mut out, mut open, mut docs) = (String::new(), 0usize, Vec::<Doc>::new());
        while i < s.len() {
            let c = s[i];
            let next = s.get(i + 1).copied();
            if c == '\\' {
                if let Some(d) = next.filter(|d| *d != '\n') {
                    out.push(if js::is_ws(d) || ";&|()`{}<>'\"#".contains(d) { '_' } else { d });
                }
                i += 2;
            } else if c == '#' && out.chars().last().is_none_or(|p| js::is_ws(p) || ";&|()".contains(p)) {
                while i < s.len() && s[i] != '\n' {
                    i += 1;
                }
            } else if c == '\'' || (c == '$' && next == Some('\'')) {
                let ansi = c == '$';
                let from = if ansi { i + 2 } else { i + 1 };
                let mut j = from;
                while j < s.len() && s[j] != '\'' {
                    j += if ansi && s[j] == '\\' { 2 } else { 1 };
                }
                if j >= s.len() {
                    out.push_str(&rest(i)); // never closed: read the rest as commands
                    i = s.len();
                    continue;
                }
                let mut v = String::new();
                let mut k = from;
                while k < j {
                    if ansi && s[k] == '\\' {
                        k += 1;
                        v.push(if s[k] == 'n' || s[k] == 't' { ' ' } else { s[k] });
                    } else {
                        v.push(s[k]);
                    }
                    k += 1;
                }
                self.word(&v, v.clone(), &mut out);
                i = j + 1;
            } else if c == '"' {
                let Some((v, j)) = self.quoted(s, i + 1, true, depth) else {
                    out.push_str(&rest(i));
                    i = s.len();
                    continue;
                };
                let mut run = String::new();
                let mut k = i + 1;
                while k < j - 1 {
                    if s[k] == '\\' && k + 1 < j - 1 && "\\\"$`\n".contains(s[k + 1]) {
                        k += 1;
                        if s[k] != '\n' {
                            run.push(s[k]);
                        }
                    } else {
                        run.push(s[k]);
                    }
                    k += 1;
                }
                self.word(&v, run, &mut out);
                i = j;
            } else if c == '<' && next == Some('<') {
                if s.get(i + 2) == Some(&'<') {
                    out.push_str("<<<");
                    i += 3;
                    continue;
                }
                let mut j = i + 2;
                let strip = s.get(j) == Some(&'-');
                if strip {
                    j += 1;
                }
                while matches!(s.get(j), Some(' ' | '\t')) {
                    j += 1;
                }
                let q = s.get(j).copied().filter(|q| *q == '\'' || *q == '"');
                let plain = q.is_none() && s.get(j) != Some(&'\\');
                if !plain {
                    j += 1;
                }
                let mut tag = String::new();
                while j < s.len() && s[j] != '\n' && q.map_or(wordish(s[j]) || s[j] == '.' || s[j] == '-', |q| s[j] != q) {
                    tag.push(s[j]);
                    j += 1;
                }
                if tag.is_empty() {
                    out.push_str("<<");
                    i += 2;
                    continue;
                }
                let at = ends(SHELL_IN, &out).then_some(self.nested.len());
                if let Some(n) = at {
                    self.nested.push(String::new());
                    out.push(' ');
                    out.push(MARK);
                    out.push_str(&n.to_string());
                }
                docs.push(Doc { tag, strip, plain, at });
                out.push(' ');
                i = if q.is_some() { j + 1 } else { j };
            } else if c == '\n' && !docs.is_empty() {
                out.push('\n');
                i += 1;
                for d in docs.drain(..) {
                    let (mut j, mut end) = (i, None);
                    while j <= s.len() && end.is_none() {
                        let stop = s[j..].iter().position(|x| *x == '\n').map_or(s.len(), |k| j + k);
                        let line: String = s[j..stop].iter().collect();
                        let line = line.strip_suffix('\r').unwrap_or(&line);
                        if (if d.strip { line.trim_start_matches('\t') } else { line }) == d.tag {
                            end = Some(j);
                            j = stop;
                        } else {
                            j = stop + 1;
                        }
                    }
                    if let Some(n) = d.at {
                        self.nested[n] = s[i.min(s.len())..end.unwrap_or(s.len())].iter().collect();
                    }
                    let Some(end) = end else { break }; // never closed: read the rest as commands
                    if d.plain {
                        self.quoted(&s[i..end], 0, false, depth + 1); // its $(…) do run
                    }
                    i = j;
                }
            } else {
                if let Some((o, j)) = self.dollar(s, i, depth) {
                    out.push_str(&o);
                    i = j;
                    continue;
                }
                if sub && c == '(' {
                    open += 1;
                }
                if sub && c == ')' {
                    if open == 0 {
                        return (out, i + 1);
                    }
                    open -= 1;
                }
                out.push(c);
                i += 1;
            }
        }
        (out, i)
    }
}
/// the text, then each $(command) in it; and the texts that a shell runs
fn scan(cmd: &str) -> (Vec<String>, Vec<String>) {
    let s: Vec<char> = cmd.chars().filter(|c| *c != MARK).collect();
    let mut sc = Scan::default();
    let mut parts = vec![sc.code(&s, 0, false, 0).0];
    parts.append(&mut sc.subs);
    (parts, sc.nested)
}
/// text with its marks replaced by '', and the numbers they held
fn unmark(s: &str) -> (String, Vec<usize>) {
    let mut parts = s.split(MARK);
    let (mut out, mut runs) = (parts.next().unwrap_or_default().to_string(), Vec::new());
    for p in parts {
        let n = p.find(|c: char| !c.is_ascii_digit()).unwrap_or(p.len());
        runs.extend(p[..n].parse::<usize>());
        out.push_str("''");
        out.push_str(&p[n..]);
    }
    (out, runs)
}
/// The command line as one text without its quoted text, for the checks that use a pattern.
fn structural(cmd: &str) -> String {
    unmark(&scan(cmd).0.join("\n")).0
}
fn assignment(w: &str) -> bool {
    w.find('=').is_some_and(|i| i > 0 && w[..i].bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_'))
}
fn base(w0: &str) -> &str {
    w0.rsplit('/').next().unwrap_or("")
}
fn expand(p: &str, dir: &str) -> String {
    let p = match p.strip_prefix('~') {
        Some(rest) if rest.is_empty() || rest.starts_with('/') => format!("{}{rest}", env::home()),
        _ => p.to_string(),
    };
    norm(&resolve(dir, &p))
}
type Vars = std::collections::HashMap<String, String>;
/// Drops NAME=value, shell keywords and wrappers (sudo -u x, timeout 5, xargs -n 1) before a command.
fn unwrap_words(w: Vec<String>, set: &mut Vec<(String, Option<String>)>) -> Vec<String> {
    let mut w: std::collections::VecDeque<String> = w.into();
    while let Some(first) = w.front().cloned() {
        if assignment(&first) {
            let (name, val) = first.split_once('=').unwrap_or_default();
            let plain = !val.is_empty() && !val.contains(['$', '`', '*', '?', '~', '\\']) && val != "''";
            set.push((name.to_string(), plain.then(|| val.to_string())));
            w.pop_front();
            continue;
        }
        if KEYWORDS.contains(&first.as_str()) {
            w.pop_front();
            continue;
        }
        let Some((name, valued, operands)) = WRAPPERS.iter().find(|(n, ..)| *n == base(&first)) else { break };
        if *name == "command" && w.get(1).is_some_and(|x| x == "-v" || x == "-V") {
            break;
        }
        w.pop_front();
        while let Some(o) = w.front().filter(|x| x.starts_with('-')).cloned() {
            w.pop_front();
            if o == "--" {
                break;
            }
            let mut cs = o.chars().skip(1);
            if LONG_VALUE.contains(&o.as_str()) || cs.next().is_some_and(|c| cs.next().is_none() && valued.contains(c)) {
                w.pop_front();
            }
        }
        for _ in 0..*operands {
            w.pop_front();
        }
    }
    w.into()
}
/// Split into simple commands; follow `cd DIR` so later git calls use the right repo.
fn commands(cmd: &str, cwd: &str, known: &Vars) -> Vec<Cmd> {
    let mut out = Vec::new();
    let mut dir = cwd.to_string();
    let mut vars = known.clone();
    let (parts, nested) = scan(cmd);
    for (n, part) in parts.iter().enumerate() {
        let start = dir.clone();
        for seg in Re::new(SPLIT, "").split(part) {
            let mut w = js::words(seg);
            let mut set = Vec::new();
            if w.first().is_some_and(|x| x == "export") && w.get(1).is_some_and(|x| assignment(x)) {
                w.remove(0);
            }
            let w = unwrap_words(w, &mut set);
            // a shell keeps NAME=value only when no command follows it on the same segment
            if w.is_empty() {
                for (name, val) in set {
                    match val {
                        Some(v) => vars.insert(name, v),
                        None => vars.remove(&name),
                    };
                }
                continue;
            }
            if w[0] == "cd" && w.len() > 1 {
                let to = match w[1].strip_prefix('~') {
                    Some(rest) if rest.is_empty() || rest.starts_with('/') => format!("{}{rest}", env::home()),
                    _ => w[1].clone(),
                };
                dir = resolve(&dir, &to);
                continue;
            }
            let mut runs = Vec::new();
            let w = w
                .iter()
                .map(|x| {
                    let (word, at) = unmark(x);
                    runs.extend(at.into_iter().filter_map(|k| nested.get(k).cloned()));
                    word
                })
                .collect();
            out.push(Cmd { w, dir: dir.clone(), vars: vars.clone(), runs });
        }
        if n > 0 {
            dir = start; // a cd inside $(…) ends with it
        }
    }
    out
}
fn sub_vars(x: &str, vars: &Vars) -> String {
    let mut out = String::new();
    let mut rest = x;
    while let Some(i) = rest.find('$') {
        out.push_str(&rest[..i]);
        let tail = &rest[i + 1..];
        let braced = tail.starts_with('{');
        let body = if braced { &tail[1..] } else { tail };
        let n = body.find(|c: char| !(c.is_ascii_alphanumeric() || c == '_')).unwrap_or(body.len());
        let closed = !braced || body[n..].starts_with('}');
        match vars.get(&body[..n]).filter(|_| n > 0 && closed) {
            Some(v) => {
                out.push_str(v);
                rest = &body[n + usize::from(braced)..];
            }
            None => {
                out.push('$');
                rest = tail;
            }
        }
    }
    out + rest
}
/// commands that run the rest of their words in a container or on another computer
const CONTAINERS: &[&str] = &["docker", "docker-compose", "podman", "kubectl", "offload"];
/// words with variables filled in and `--site=x` split
fn bench_words(w: &[String], vars: &Vars) -> Vec<String> {
    w.iter()
        .map(|x| sub_vars(x, vars))
        .flat_map(|x| match x.strip_prefix("--site=") {
            Some(s) => vec!["--site".to_string(), s.to_string()],
            None => vec![x],
        })
        .collect()
}
/// git: skip global options.
fn git_call(c: &Cmd) -> Option<GitCall<'_>> {
    if base(&c.w[0]) != "git" {
        return None;
    }
    let (w, mut i, mut d) = (&c.w, 1, c.dir.clone());
    while i < w.len() && w[i].starts_with('-') {
        if w[i] == "-C" && i + 1 < w.len() {
            d = resolve(&d, &w[i + 1]);
            i += 2;
        } else if ["-c", "--git-dir", "--work-tree", "--namespace"].contains(&w[i].as_str()) {
            i += 2;
        } else {
            i += 1;
        }
    }
    Some(GitCall { sub: w.get(i).map_or("", String::as_str), args: w.get(i + 1..).unwrap_or(&[]), dir: d })
}
fn any(args: &[String], re: &str) -> bool {
    let re = Re::new(re, "");
    args.iter().any(|a| re.test(a))
}
fn one_of(args: &[String], of: &[&str]) -> bool {
    args.iter().any(|a| of.contains(&a.as_str()))
}
// Force-push and --all/--mirror are blocked (rule E07).
fn git_push(c: &Cmd) -> Option<Decision> {
    let g = git_call(c).filter(|g| g.sub == "push")?;
    if any(g.args, r"^--force(-with-lease|-if-includes)?(=|$)") || any(g.args, r"^-[a-zA-Z]*f[a-zA-Z]*$") || any(g.args, r"^\+") {
        return Some(deny("force-push is blocked (rule E07)"));
    }
    one_of(g.args, &["--all", "--mirror"]).then(|| deny("push --all/--mirror is blocked (rule E07)"))
}
// Syncthing conflict copies never go into git.
fn sync_conflict(c: &Cmd) -> Option<Decision> {
    let g = git_call(c).filter(|g| g.sub == "add" || g.sub == "commit")?;
    let why = "a *.sync-conflict-* file would be committed; merge it by hand and delete it first";
    let conflict = Re::new("sync-conflict", "i");
    if g.args.iter().any(|a| conflict.test(a)) {
        return Some(deny(why));
    }
    let broad = if g.sub == "add" {
        g.args.iter().any(|a| ["-A", "--all", ".", "-u", "--update", ":/"].contains(&a.as_str()) || a.contains('*'))
    } else {
        any(g.args, r"^-[a-zA-Z]*a[a-zA-Z]*$") || one_of(g.args, &["--all"])
    };
    let staged = git(&g.dir, &["diff", "--cached", "--name-only"]);
    if g.sub == "commit" && conflict.test(&staged) {
        return Some(deny(why));
    }
    (broad && conflict.test(&git(&g.dir, &["status", "--porcelain", "--untracked-files=all"]))).then(|| deny(why))
}

/// a site is a folder, and the Mac and Windows ignore case in its name
fn same_site(a: &str, b: &str) -> bool {
    a.to_lowercase() == b.to_lowercase()
}
// cp and rsync only read their sources, so a backup may be copied out of a protected site: the target, or None when
// the command can change a source, or when the target cannot be told from the words
fn copy_target(cmd: &str, words: &[String]) -> Option<String> {
    let bad = match cmd {
        "cp" => r"^-\w*[lst]|^--(link|symbolic|target|reflink)",
        "rsync" => r"^--(remove-s|backup|write|log-file|partial-dir|temp-dir|only-write)|^-\w*[bT]",
        _ => return None,
    };
    let w: Vec<&String> = words[1..].iter().filter(|x| !has(r"^(\d|&)?>(&\d|/dev/null)$", x)).collect();
    let to: Vec<&&String> = w.iter().filter(|x| !x.starts_with('-')).collect();
    let last = to.last()?;
    if to.len() < 2 || w.iter().any(|x| x.contains(['<', '>'])) || last.contains(['$', '`']) || w.last()?.starts_with('-') {
        return None;
    }
    if w.iter().any(|x| x.starts_with('-') && has(bad, x)) {
        return None;
    }
    Some((**last).clone())
}
/// sites, sites/* or sites/real*: true when that bench folder really holds the site
fn covers_site(abs: &str, site: &str) -> bool {
    let Some(m) = Re::new(r"^(.*/sites)(?:/([^/]*))?(?:/|$)", "").captures(abs) else { return false };
    let (sites, name) = (m[1].clone().unwrap_or_default(), m[2].clone().unwrap_or_default());
    if (!name.is_empty() && !name.contains(['*', '?', '['])) || !Path::new(&sites).join(site).exists() {
        return false;
    }
    let one = Re::new(r"\[[^\]]*\]", "").replace_all(&name, "?");
    name.is_empty() || has_i(&format!("^{}$", js::escape(&one).replace("\\*", ".*").replace("\\?", ".")), site)
}

impl Guard {
    // ---------- sites (site.mjs) ----------
    fn protected_sites(&self) -> Vec<&str> {
        let mut out: Vec<&str> = Vec::new();
        for s in list(&self.rules, "protectedSites").into_iter().chain(list(&self.cfg, "protectedSites")) {
            if !out.contains(&s) {
                out.push(s);
            }
        }
        out
    }
    // what sites.mjs recorded about a site, or null
    fn site_record(&self, site: &str) -> Option<&Value> {
        self.cfg.get("sites")?.as_object()?.iter().find(|(k, _)| same_site(k, site)).map(|(_, v)| v)
    }
    fn is_client_site(&self, site: &str) -> bool {
        self.site_record(site).is_some_and(|r| str_of(r, "kind") == "client")
    }
    fn is_kept_site(&self, site: &str) -> bool {
        self.site_record(site).is_some_and(|r| str_of(r, "kind") == "keep")
    }
    fn is_dev_site(&self, site: &str) -> bool {
        !site.is_empty()
            && !self.protected_sites().iter().any(|p| same_site(p, site))
            && !self.is_client_site(site)
            && (has_i(str_of(&self.rules, "devSitePattern"), site) || list(&self.cfg, "devSites").contains(&site))
    }
    fn protected_in(&self, text: &str) -> Option<&str> {
        self.protected_sites().into_iter().find(|s| has_i(&format!(r#"(^|[/\s'"=]){}($|[/\s'"])"#, js::escape(s)), text))
    }
    // ---------- secrets: matched against file paths only ----------
    fn secret_why(&self, p: &str) -> Option<&str> {
        let s = norm(p);
        let ok = str_of(&self.rules, "secretPathAllow");
        if s.is_empty() || (!ok.is_empty() && has_i(ok, &s)) {
            return None;
        }
        entries(&self.rules, "secretPaths").iter().find(|r| has_i(str_of(r, "re"), &s)).map(|r| str_of(r, "why"))
    }

    // the files a command reads are checked, not its text
    fn secret_read(&self, c: &Cmd) -> Option<Decision> {
        let w = &c.w;
        let mut files: Vec<&str> = Vec::new();
        for (k, x) in w.iter().enumerate() {
            if x == "<" {
                if let Some(n) = w.get(k + 1) {
                    files.push(n);
                }
            } else if x.len() > 1 && x.starts_with('<') && !x[1..].starts_with(['<', '(']) {
                files.push(&x[1..]);
            }
        }
        let cmd = base(&w[0]);
        if READERS.contains(&cmd) {
            let pattern_first = PATTERN_FIRST.contains(&cmd);
            let mut skip_pattern = pattern_first;
            let mut k = 1;
            while k < w.len() {
                let x = w[k].as_str();
                k += 1;
                if x == "<" {
                    k += 1;
                    continue;
                }
                if pattern_first
                    && cmd != "sed"
                    && ["-e", "--regexp", "-f", "--file", "-g", "--glob", "-t", "--type", "-A", "-B", "-C", "-m", "-n", "-c"]
                        .contains(&x)
                {
                    if x == "-e" || x == "--regexp" {
                        skip_pattern = false;
                    }
                    if x != "-n" && x != "-c" {
                        k += 1;
                    }
                    continue;
                }
                if cmd == "sed" && (x == "-e" || x == "-f") {
                    skip_pattern = false;
                    k += 1;
                    continue;
                }
                if x.starts_with('-') || x.starts_with('<') {
                    continue;
                }
                if skip_pattern {
                    skip_pattern = false;
                    continue;
                }
                files.push(x);
            }
        }
        // git show REF:FILE prints that file
        if let Some(g) = git_call(c).filter(|g| g.sub == "show" || g.sub == "cat-file") {
            files.extend(g.args.iter().filter_map(|x| x.split_once(':').map(|(_, f)| f)));
        }
        files
            .iter()
            .find_map(|f| {
                // .env* and .env.* read .env files too
                self.secret_why(&expand(f, &c.dir)).or_else(|| {
                    f.ends_with(['*', '?']).then(|| self.secret_why(&expand(f.trim_end_matches(['.', '*', '?']), &c.dir))).flatten()
                })
            })
            .map(deny)
    }

    // bench site commands. Protected sites: nothing but a backup (which asks).
    fn bench_site(&self, c: &Cmd) -> Option<Decision> {
        let inside = CONTAINERS.contains(&base(&c.w[0])) && one_of(&c.w, &["exec", "run", "--"]);
        let start = if inside { c.w.iter().rposition(|x| base(x) == "bench").unwrap_or(0) } else { 0 };
        if base(&c.w[start]) != "bench" {
            return None;
        }
        if env::local_config_broken() {
            return Some(ask("foreman.local.json is not valid JSON, so the protected sites are unknown; repair it first (rule E28)"));
        }
        let words = bench_words(&c.w[start..], &c.vars);
        let w: Vec<&str> = words.iter().map(String::as_str).collect();
        let prot = self.protected_sites();
        let si = w.iter().position(|x| *x == "--site");
        let site = si.and_then(|i| w.get(i + 1)).copied().unwrap_or("");
        let sub = w
            .iter()
            .enumerate()
            .find(|(k, x)| !x.starts_with('-') && *k > 0 && Some(*k) != si.map(|i| i + 1))
            .map_or("", |(_, x)| *x);
        if let Some(hit) = w.iter().find(|x| prot.iter().any(|p| same_site(p, x))) {
            return Some(if sub == "backup" {
                ask(format!("backup of the protected site {hit} (rule E28)"))
            } else {
                deny(format!("{hit} is a protected site (real data); no bench command may touch it (rule E28)"))
            });
        }
        if site == "all" && !prot.is_empty() && sub != "backup" {
            return Some(deny(format!("--site all includes the protected site {}; name the site (rule E28)", prot[0])));
        }
        let is_dev = self.is_dev_site(site);
        if sub == "migrate" {
            if site.is_empty() {
                return Some(ask("bench migrate without --site runs on the default site or every site; name the site"));
            }
            if site.contains(['$', '%']) {
                return Some(deny(format!("write the site name in the command itself; the guard cannot see what {site} holds")));
            }
            if self.is_client_site(site) {
                return Some(ask(format!("{site} holds client data; a migrate needs your yes (rules E28, F22)")));
            }
            if !is_dev {
                return Some(deny(format!("migrate on non-dev site {site} is blocked (rule F22)")));
            }
            return (!inside).then(|| allow(format!("migrate on dev site {site}")));
        }
        if is_dev && !inside && (sub == "backup" || sub == "run-tests") {
            return Some(allow(format!("{sub} on dev site {site}")));
        }
        (!site.is_empty() && !is_dev && SITE_WRITES.contains(&sub)).then(|| ask(format!("bench {sub} on non-dev site {site}")))
    }
    // drop, restore, reinstall and a nested migrate run unasked when every such bench call names a local dev site
    fn dev_bench_only(&self, cmd: &str, verbs: &str, cwd: &str) -> bool {
        if has(r"(^|[\s;&|(])(ssh|docker|kubectl|offload)\s", cmd) {
            return false;
        }
        let named = cmd.split_inclusive(|c: char| c.is_whitespace() || c == '"' || c == '\'').collect::<Vec<_>>();
        let word = Re::new(&format!(r#"^({verbs})([;&|)].*)?$"#), "");
        let named = named.iter().filter(|p| word.test(p.trim_end_matches(|c: char| c.is_whitespace() || c == '"' || c == '\''))).count();
        let verb = Re::new(&format!("^({verbs})$"), "");
        let mut seen = 0;
        for c in commands(&cmd.replace(['"', '\''], " "), cwd, &Vars::new()) {
            let w = bench_words(&c.w, &c.vars);
            let Some(b) = w.iter().position(|x| base(x) == "bench") else { continue };
            let Some(k) = (b + 1..w.len()).find(|i| verb.test(&w[*i])) else { continue };
            let site = if w[k] == "drop-site" {
                w[k + 1..].iter().find(|x| !x.starts_with('-'))
            } else {
                w.iter().position(|x| x == "--site").and_then(|i| w.get(i + 1))
            };
            if !site.is_some_and(|s| !s.contains(['$', '`', '%']) && self.is_dev_site(s) && (verbs == "migrate" || !self.is_kept_site(s))) {
                return false;
            }
            seen += 1;
        }
        seen > 0 && seen >= named
    }
    // shell commands that change files under a protected site's folder
    fn protected_files(&self, c: &Cmd) -> Option<Decision> {
        let (cmd, prot) = (base(&c.w[0]), self.protected_sites());
        if prot.is_empty() {
            return None;
        }
        let words: Vec<String> = c.w.iter().map(|x| sub_vars(x, &c.vars)).collect();
        let writes = FILE_VERBS.contains(&cmd)
            || (cmd == "find" && any(&words, r"^-(delete|exec|execdir|ok)$"))
            || (["sed", "perl"].contains(&cmd) && any(&words, r"^-\w*i|^--in-place"));
        let files: Vec<String> = if let Some(to) = copy_target(cmd, &words) {
            vec![to]
        } else if writes {
            words[1..].to_vec()
        } else {
            // a redirect writes its target whatever the command is
            let line = words.join(" ");
            let target = regex::Regex::new(r">\|?\s*([^\s<>]+)").unwrap();
            target.captures_iter(&line).map(|m| m[1].to_string()).collect()
        };
        if files.is_empty() {
            return None;
        }
        let hit = self
            .protected_in(&files.join(" "))
            .or_else(|| prot.into_iter().find(|s| files.iter().any(|x| covers_site(&expand(x, &c.dir), s))));
        hit.map(|hit| deny(format!("{hit} is a protected site (real data); this command changes its files (rule E28)")))
    }
    // commands that can destroy uncommitted or unpushed work always ask first
    fn destructive(&self, c: &Cmd) -> Option<Decision> {
        if let Some(g) = git_call(c) {
            let a = g.args;
            let flag = |re: &str| any(a, re);
            let first = a.first().map_or("", String::as_str);
            if g.sub == "reset" && one_of(a, &["--hard"]) {
                return Some(ask("git reset --hard discards uncommitted work"));
            }
            if g.sub == "clean" && !flag(r"^(-[a-zA-Z]*n[a-zA-Z]*|--dry-run)$") {
                return Some(ask("git clean deletes untracked files"));
            }
            if g.sub == "stash" && (first == "drop" || first == "clear") {
                return Some(ask(format!("git stash {first} deletes stashed work")));
            }
            if g.sub == "branch" && (flag(r"^-[a-zA-Z]*D[a-zA-Z]*$") || (flag(r"^(-d|--delete)$") && flag(r"^(-f|--force)$"))) {
                return Some(ask("git branch -D deletes an unmerged branch"));
            }
            if g.sub == "checkout" && (one_of(a, &["--", "."]) || flag(r"^(-f|--force)$")) {
                // `-- <paths>` / `<ref> -- <paths>` / `.`: ask only when a named path has uncommitted changes
                let paths: Option<Vec<&str>> = match a.iter().position(|x| x == "--") {
                    Some(k) => Some(a[k + 1..].iter().map(String::as_str).collect()),
                    None if one_of(a, &["."]) && !flag(r"^(-f|--force)$") => Some(vec!["."]),
                    None => None,
                };
                if let Some(p) = paths.filter(|p| !p.is_empty() && !p.iter().any(|x| x.starts_with('-') || *x == ":/" || x.contains(['$', '`']))) {
                    let mut args = vec!["status", "--porcelain", "--untracked-files=no", "--"];
                    args.extend(p);
                    if git_ok(&g.dir, &args).is_some_and(|o| o.is_empty()) {
                        return None;
                    }
                }
                return Some(ask("git checkout over files discards uncommitted work"));
            }
            if g.sub == "checkout" && flag("^-B$") {
                return Some(ask("git checkout -B moves an existing branch and can lose its commits"));
            }
            if g.sub == "switch" && flag("^(-f|--force|--discard-changes|-C|--force-create)$") {
                return Some(ask("git switch with this option discards uncommitted work or moves a branch"));
            }
            if g.sub == "restore" && !(one_of(a, &["--staged"]) && !one_of(a, &["--worktree"])) {
                return Some(ask("git restore discards uncommitted work"));
            }
            if g.sub == "worktree" && first == "remove" && flag(r"^(-f|--force)$") {
                // ask only when the worktree is dirty or its branch has commits no remote has
                if let Some(wt) = a[1..].iter().find(|x| !x.starts_with('-')) {
                    let wt = match wt.strip_prefix('~') {
                        Some(rest) if rest.is_empty() || rest.starts_with('/') => format!("{}{rest}", env::home()),
                        _ => wt.clone(),
                    };
                    let dir = resolve(&g.dir, &wt);
                    if !wt.contains(['$', '`']) && Path::new(&dir).exists() {
                        let clean = git_ok(&dir, &["status", "--porcelain", "--untracked-files=all"]).is_some_and(|o| o.is_empty());
                        let pushed = git_ok(&dir, &["rev-list", "--count", "HEAD", "--not", "--remotes"]).is_some_and(|o| o == "0");
                        if clean && pushed {
                            return None;
                        }
                    }
                }
                return Some(ask("git worktree remove --force discards uncommitted work"));
            }
            return None;
        }
        let args = &c.w[1..];
        if base(&c.w[0]) != "rm" || !(any(args, r"^-[a-zA-Z]*[rR][a-zA-Z]*$") || one_of(args, &["--recursive"])) {
            return None;
        }
        let pattern = str_of(&self.rules, "rmSafeTargets");
        let safe = (!pattern.is_empty()).then(|| Re::new(pattern, "i"));
        let here = format!("{}/", norm(&c.dir));
        let var = regex::Regex::new(r"\$\{([A-Za-z0-9_]+)\}|\$([A-Za-z0-9_]+)").unwrap();
        let sub = |x: &String| {
            var.replace_all(x, |m: &regex::Captures| {
                let n = m.get(1).or_else(|| m.get(2)).map_or("", |g| g.as_str());
                c.vars.get(n).cloned().unwrap_or_else(|| m[0].to_string())
            })
            .into_owned()
        };
        let expanded: Vec<String> = args.iter().filter(|x| !x.starts_with('-')).map(sub).collect();
        let risky = expanded.iter().find(|t| {
            if has(r"^(\.|\.\.|\*|~|/)$", t) || has(r"(^|/)\.\.(/|$)", t) || has(r"(^|/)\.git(/|$)", t) {
                return true;
            }
            let abs = expand(t, &c.dir);
            if safe.as_ref().is_some_and(|s| s.test(&abs)) {
                return false;
            }
            t.contains('$') || !abs.starts_with(&here)
        });
        risky.map(|r| ask(format!("rm -r of {r} is outside the working folder or a rebuildable folder")))
    }

    /// Rule E08: a deploy runs unasked only with a key file in the project folder and a fresh gate pass.
    /// Key files are found by name; they are never opened. Err: why it is not ready.
    fn deploy_ready(&self, cwd: &str) -> Result<(), String> {
        let d = self.rules.get("deploy").cloned().unwrap_or_default();
        let top = git(cwd, &["rev-parse", "--show-toplevel"]);
        if top.is_empty() {
            return Err("not inside a git repo".into());
        }
        let pattern = str_of(&d, "keyName");
        let name = Re::new(if pattern.is_empty() { "^$" } else { pattern }, "i");
        let public = Re::new(r"\.pub$", "i");
        let dirs = if d.get("keyDirs").is_some() { list(&d, "keyDirs") } else { vec![""] };
        let key = dirs.iter().any(|sub| {
            std::fs::read_dir(Path::new(&top).join(sub)).is_ok_and(|rd| {
                rd.filter_map(Result::ok).any(|e| {
                    let f = e.file_name().to_string_lossy().into_owned();
                    name.test(&f) && !public.test(&f)
                })
            })
        });
        if !key {
            return Err("no SSH key file in the project folder".into());
        }
        let git_dir = git(cwd, &["rev-parse", "--absolute-git-dir"]);
        let stamp = env::read_json(&Path::new(&git_dir).join("kit-gate-pass")).unwrap_or_default();
        if !js::truthy(stamp.get("head")) {
            return Err("no gate pass recorded; run node <kit>/scripts/gate.mjs".into());
        }
        if stamp.get("head").and_then(Value::as_str) != Some(git(cwd, &["rev-parse", "HEAD"]).as_str()) {
            return Err("the gate passed on another commit; run it again".into());
        }
        if js::truthy(stamp.get("derived")) {
            return Err("this repo declares no gate of its own; write one with gate.mjs --init".into());
        }
        let limit = d.get("gateFreshMinutes").and_then(Value::as_f64).unwrap_or(120.0);
        match env::parse_iso(str_of(&stamp, "at")) {
            Some(at) if (env::now_ms() - at) as f64 > limit * 60e3 => {
                return Err(format!("the gate pass is older than {limit} minutes; run it again"))
            }
            Some(_) => {}
            None => {
                js::set_unsure();
                return Err("the time of the gate pass cannot be read".into());
            }
        }
        if !git(cwd, &["status", "--porcelain", "--untracked-files=no"]).is_empty() {
            return Err("uncommitted changes since the gate passed".into());
        }
        Ok(())
    }

    // local development runs unasked; anything remote, shared, or that deletes stored data still asks
    fn local_dev(&self, kind: &str, s: &str, plain: &str, cwd: &str) -> bool {
        match kind {
            "docker" => {
                if has(r"\bDOCKER_(HOST|CONTEXT)=", plain)
                    || has(r"^(tcp|ssh):", &env::var("DOCKER_HOST").unwrap_or_default())
                    || has(r"\bdocker\s+(-H|--host|-c|--context)\b", s)
                {
                    return false;
                }
                let rest = Re::new(r"^.*?\b(stop|kill|rm|down)\b", "")
                    .captures(s)
                    .and_then(|c| c[0].clone())
                    .map_or(s, |m| &s[m.len()..]);
                if has(r"\s(-[a-z]*v[a-z]*|--volumes)(=|\s|$)", rest) {
                    return false;
                }
                has(r"\bdocker\s+(stop|kill|rm)\b", s) || has(r"\bdocker[\s-]compose\b.*\b(down|rm)\b", s)
            }
            "offload" => !has(r"--workspace\b", s),
            "k8s" => {
                let ns = Re::new(r"(?:^|\s)(?:-n|--namespace)(?:=|\s+)(\S+)", "")
                    .captures(s)
                    .and_then(|c| c[1].clone())
                    .unwrap_or_default();
                if ns.is_empty()
                    || !list(&self.cfg, "devNamespaces").contains(&ns.as_str())
                    || has(r"\s(-A|--all-namespaces)\b", s)
                {
                    return false;
                }
                // cluster-wide objects ignore the namespace; a volume claim holds data
                let flag = Re::new(r"(^|\s)(-n|--namespace)(=|\s+)\S+", "");
                let bare = match flag.captures(s).and_then(|c| c[0].clone()) {
                    Some(m) => s.replacen(&m, " ", 1),
                    None => s.to_string(),
                };
                !has_i(
                    r"\b(drain|cordon|uncordon)\b|[\s,](no|nodes?|ns|namespaces?|pv|persistentvolumes?|pvc|persistentvolumeclaims?|crds?|customresourcedefinitions?|clusterroles?|clusterrolebindings?|storageclass(es)?)([\s,/]|$)",
                    &bare,
                )
            }
            "dev-dependency" => {
                if has(r"\s(-g|--global)\b", s) {
                    return false;
                }
                has(r"\b(npm|pnpm|yarn|bun)\b.*\s(-D|--save-dev|--dev)(\s|$)", s)
                    || has(r"\bbun\s+add\b.*\s-d(\s|$)", s)
                    || has(r"\b(cargo|uv)\s+add\b.*\s--dev(\s|$)", s)
                    || has(r"\b(uv|poetry)\s+add\b.*\s--group(=|\s+)dev(\s|$)", s)
            }
            "medusa" => {
                let url = Re::new(r"\bDATABASE_URL=(\S+)", "")
                    .captures(plain)
                    .and_then(|c| c[1].clone())
                    .or_else(|| env::var("DATABASE_URL"))
                    .unwrap_or_default();
                if !url.is_empty() {
                    return has(r"^\w+://([^@/]*@)?(localhost|127\.0\.0\.1|\[::1\])([:/]|$)", &url);
                }
                let top = git(cwd, &["rev-parse", "--show-toplevel"]);
                let name = basename(if top.is_empty() { cwd } else { &top });
                list(&self.cfg, "localDatabases").contains(&name.as_str())
            }
            _ => false,
        }
    }

    /// depth and vars: for text that a nested shell runs; inside: that shell is in a container
    fn bash(&self, cmd: &str, cwd: &str, depth: usize, vars: &Vars, inside: bool) -> Option<Decision> {
        if depth > 4 {
            return Some(ask("too many shells inside each other to check"));
        }
        let bare = structural(cmd);
        // commands that run text again (sh -c, eval, ssh …) are checked on the raw text
        let raw = has(r"\b(sh|bash|zsh|dash|fish)\s+(-\w+\s+)*-\w*c\b|(^|[\s;&|(`/])(eval|ssh|source|watch|parallel)(?=\s)|(^|[\s;&|(`/])xargs(?=\s)(?!\s+(-\S+\s+)*(echo|printf)(\s|$))|(^|[\s;&|])\.\s", &bare)
            // a here-doc that feeds a shell or ssh is code
            || has(r"(^|[\s;&|(`/])(sh|bash|zsh|dash|fish|ssh)\b[^\n;&|]*<<", cmd);
        // dumping the whole environment prints every secret in it
        let dumps = Re::new(r"^(printenv|env|set|export\s+-p|declare\s+-x)$", "");
        if Re::new(SPLIT, "").split(&bare).iter().any(|seg| dumps.test(js::trim(seg))) {
            return Some(deny("dumping the whole environment is blocked; it may contain secrets (rule E10)"));
        }
        if raw {
            for key in ["secretRaw", "gitPushRaw"] {
                if let Some(r) = entries(&self.rules, key).iter().find(|r| has_i(str_of(r, "re"), cmd)) {
                    return Some(deny(str_of(r, "why")));
                }
            }
            if let Some(hit) = self.protected_in(cmd) {
                if has(r"\bbench\b", cmd) {
                    return Some(deny(format!("{hit} is a protected site (real data); no bench command may touch it (rule E28)")));
                }
            }
        }
        let (mut allowed, mut wait) = (None, None);
        let cmds = commands(cmd, cwd, vars);
        for c in &cmds {
            let mut d = self
                .secret_read(c)
                .or_else(|| git_push(c))
                .or_else(|| sync_conflict(c))
                .or_else(|| self.bench_site(c))
                .or_else(|| self.protected_files(c))
                .or_else(|| if inside { None } else { self.destructive(c) });
            let first = base(&c.w[0]);
            for text in &c.runs {
                if d.as_ref().is_some_and(|d| d.kind == Kind::Deny) {
                    break;
                }
                let n = self.bash(text, &c.dir, depth + 1, &c.vars, inside || CONTAINERS.contains(&first) || first == "ssh");
                if n.as_ref().is_some_and(|n| {
                    n.kind == Kind::Deny || (n.kind == Kind::Ask && d.as_ref().is_none_or(|d| d.kind == Kind::Allow))
                }) {
                    d = n;
                }
            }
            match d {
                Some(d) if d.kind == Kind::Deny => return Some(d),
                Some(d) if d.kind == Kind::Ask => wait = wait.or(Some(d)),
                Some(d) => allowed = allowed.or(Some(d)),
                None => {}
            }
        }
        if wait.is_some() {
            return wait;
        }
        if raw && has(r"\bbench\b[^;&|\n]*\bmigrate\b", cmd) && !self.dev_bench_only(cmd, "migrate", cwd) {
            return Some(ask("bench migrate inside a nested shell; check the site"));
        }
        if has(r"\b(psql|mysql|mariadb|mysqladmin)\b", &bare) && has_i(r"\bdrop\s+(database|schema)\b", cmd) {
            return Some(ask("database drop needs your yes (rule E28)"));
        }
        if has(r"NODE_ENV=production[^;&|\n]*medusa\s+db:(migrate|sync)|medusa\s+db:(migrate|sync)[^;&|\n]*--production", cmd) {
            return Some(deny("production Medusa migrations are blocked (rule E28)"));
        }
        // a remote command is quoted text: for ssh, check the whole command, quotes included
        let text = if has(r"(^|[\s;&|(])ssh\s", &bare) { cmd } else { bare.as_str() };
        let deploy = self.rules.get("deploy").map_or("", |d| str_of(d, "re"));
        let dep = (!deploy.is_empty() && has_i(deploy, text)).then(|| self.deploy_ready(cwd));
        // database, publish and infrastructure asks win over a ready deploy
        for r in entries(&self.rules, "bashAsk") {
            let re = Re::new(str_of(r, "re"), "i");
            let local = str_of(r, "local");
            if !re.test(text) || (inside && local == "dev-dependency") {
                continue;
            }
            if local == "bench" {
                if self.dev_bench_only(cmd, "drop-site|restore|reinstall", cwd) {
                    continue;
                }
            } else if !local.is_empty() && !raw && text == bare {
                let own: Vec<(String, &str)> =
                    cmds.iter().map(|c| (c.w.join(" "), c.dir.as_str())).filter(|(s, _)| re.test(s)).collect();
                if !own.is_empty() && own.iter().all(|(s, dir)| self.local_dev(local, s, &bare, dir)) {
                    continue;
                }
            }
            return Some(ask(str_of(r, "why")));
        }
        match dep {
            Some(Err(why)) => return Some(ask(format!("a deploy needs your yes here: {why} (rule E08)"))),
            Some(Ok(())) => {}
            None => {
                if let Some(p) = list(&self.cfg, "prodPatterns").into_iter().find(|p| has_i(p, cmd)) {
                    return Some(ask(format!("touches a production target ({p})")));
                }
            }
        }
        // pre-approve only a single plain command, never one chained with others
        allowed.filter(|_| cmds.len() == 1 && !raw)
    }

    fn edit(&self, abs: &str, cwd: &str) -> Option<Decision> {
        let top = git(&dirname(abs), &["rev-parse", "--show-toplevel"]);
        let top = norm(if top.is_empty() { cwd } else { &top });
        let under = |root: &str| abs.strip_prefix(&format!("{root}/")).unwrap_or(abs).to_string();
        let rel = under(&top);
        if list(&self.rules, "alwaysVendored").iter().any(|g| env::glob(g, abs)) {
            return Some(deny(format!("{rel} is vendored/generated; never edit it (rule E09)")));
        }
        if let Some(vend) = env::find_up(&dirname(abs), ".claude/vendored.txt") {
            let r2 = under(&norm(&dirname(&dirname(&vend))));
            if let Some(line) = env::list_lines(Path::new(&vend)).iter().find(|l| env::glob(l, &r2)) {
                return Some(deny(format!("{r2} is vendored ({line}); never edit it (rule E09)")));
            }
        }
        // worker sessions: owns.txt at the worktree root limits edits
        let owns = Path::new(&top).join(".claude").join("owns.txt");
        if owns.exists() {
            let lines = env::list_lines(&owns);
            if lines.iter().filter_map(|l| l.strip_prefix("contract:")).any(|g| env::glob(g, &rel)) {
                return Some(deny(format!("{rel} is a contract file; workers never edit contracts")));
            }
            if rel.starts_with(".claude/tasks/") {
                return None; // status and questions
            }
            if !lines.iter().filter(|l| !l.starts_with("contract:")).any(|g| env::glob(g, &rel)) {
                return Some(deny(format!(
                    "{rel} is outside this unit's owned files (.claude/owns.txt); write a question instead"
                )));
            }
        }
        None
    }

    fn decide(&self, input: &Value) -> Option<Decision> {
        let tool = str_of(input, "tool_name");
        let null = Value::Null;
        let ti = input.get("tool_input").unwrap_or(&null);
        let cwd = match input.get("cwd") {
            Some(v) if js::truthy(Some(v)) => v.as_str()?.to_string(),
            _ => std::env::current_dir().ok()?.to_string_lossy().into_owned(),
        };
        // a connector signed in to a Frappe site: these calls can change its data
        if has(r"^mcp__.+__(create_document|update_document|delete_document|call_method|call_document_method)$", tool) {
            return Some(ask("this connector call can change a live Frappe site (rule E08)"));
        }
        if tool == "Bash" {
            return self.bash(&js::first(ti, &["command"]), &cwd, 0, &Vars::new(), false);
        }
        let writes = ["Edit", "Write", "MultiEdit", "NotebookEdit"].contains(&tool);
        if !writes && !["Read", "Grep", "Glob"].contains(&tool) {
            return None;
        }
        let file = js::first(ti, &["file_path", "notebook_path", "path"]);
        let abs = norm(&resolve(&cwd, if file.is_empty() { "." } else { &file }));
        let why = self
            .secret_why(&abs)
            .or_else(|| (tool == "Glob").then(|| self.secret_why(&norm(&js::first(ti, &["pattern", "glob"])))).flatten())
            .or_else(|| {
                let glob = norm(&js::first(ti, &["glob"]));
                (tool == "Grep").then(|| self.secret_why(glob.trim_end_matches(['.', '*', '?']))).flatten()
            });
        if let Some(why) = why {
            return Some(deny(why));
        }
        if writes && !file.is_empty() {
            if let Some(site) = self.protected_sites().into_iter().find(|s| abs.to_lowercase().contains(&format!("/sites/{}/", s.to_lowercase()))) {
                return Some(deny(format!("{site} is a protected site (real data); its files are never edited (rule E28)")));
            }
            return self.edit(&abs, &cwd);
        }
        None
    }
}

/// What the guard says about one hook input. None: no opinion.
pub fn decide(input: &Value) -> Option<Decision> {
    Guard { rules: env::rules(), cfg: env::local_config() }.decide(input)
}
