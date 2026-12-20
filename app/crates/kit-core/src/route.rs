//! PreToolUse routing guard for start_session and Agent (Task): port of kit/hooks/route-guard.mjs and lib/route.mjs.
use crate::env;
use crate::js::{self, truthy, Re};
use serde_json::{json, Map, Value};
use std::path::{Path, PathBuf};

const MODEL_ORDER: &[&str] = &["haiku", "sonnet", "opus", "fable"];

/// What the hook writes and how it exits.
#[derive(Default)]
pub struct Output {
    pub code: i32,
    pub out: String,
    pub err: String,
}

#[derive(Clone)]
struct Setting {
    route: Option<String>,
    alias: String,
    effort: String,
    model: String,
    reason: String,
}
struct Router {
    routing: Value,
    cfg: Value,
}
type Res<T> = Result<T, String>;

fn s<'a>(v: &'a Value, k: &str) -> &'a str {
    v.get(k).and_then(Value::as_str).unwrap_or("")
}
fn arr<'a>(v: &'a Value, k: &str) -> &'a [Value] {
    v.get(k).and_then(Value::as_array).map(Vec::as_slice).unwrap_or(&[])
}
fn has_str(a: &[Value], x: &str) -> bool {
    a.iter().any(|v| v.as_str() == Some(x))
}

impl Router {
    fn models(&self) -> Map<String, Value> {
        self.routing.get("models").and_then(Value::as_object).cloned().unwrap_or_default()
    }
    fn efforts(&self) -> &[Value] {
        arr(&self.routing, "effortLevels")
    }
    fn routes(&self) -> &[Value] {
        arr(&self.routing, "routes")
    }
    fn to_alias(&self, name: &str) -> Option<String> {
        if name.is_empty() {
            return None;
        }
        let n = Re::new(r"\[.*\]$", "").replace_all(&name.to_lowercase(), "");
        let n = js::trim(&n);
        let models = self.models();
        if models.contains_key(n) {
            return Some(n.to_string());
        }
        if let Some((a, _)) = models.iter().find(|(_, m)| s(m, "id") == n) {
            return Some(a.clone());
        }
        MODEL_ORDER.iter().find(|a| n.contains(*a)).map(|a| a.to_string())
    }
    fn remap(&self, alias: &str) -> String {
        let models = self.models();
        let mut seen = Vec::new();
        let mut a = alias.to_string();
        while let Some(next) = self.cfg.get("modelRemap").and_then(|m| m.get(&a)).and_then(Value::as_str) {
            if next.is_empty() || seen.contains(&a) || !models.contains_key(next) {
                break;
            }
            seen.push(a.clone());
            a = next.to_string();
        }
        a
    }
    fn id_of(&self, alias: &str) -> String {
        self.models().get(alias).map(|m| s(m, "id").to_string()).unwrap_or_default()
    }
    fn floor_ids(&self) -> Vec<String> {
        arr(&self.routing, "floors").iter().flat_map(|f| arr(f, "ids")).filter_map(Value::as_str).map(String::from).collect()
    }
    fn floor_min(&self, id: &str) -> Option<(String, String)> {
        let f = arr(&self.routing, "floors").iter().find(|f| has_str(arr(f, "ids"), id))?;
        let m = f.get("min")?;
        Some((s(m, "model").to_string(), s(m, "effort").to_string()))
    }
    fn eff_rank(&self, e: &str) -> i64 {
        self.efforts().iter().position(|x| x.as_str() == Some(e)).map_or(-1, |i| i as i64)
    }
    fn below_floors(&self, alias: &str, effort: &str, ids: &[String]) -> Vec<String> {
        ids.iter()
            .filter(|id| {
                self.floor_min(id)
                    .is_some_and(|(m, e)| mod_rank(alias) < mod_rank(&m) || self.eff_rank(effort) < self.eff_rank(&e))
            })
            .cloned()
            .collect()
    }
    fn pick(&self, text: &str) -> Res<(Value, String)> {
        let t = stems(text);
        let (mut best, mut score) = (None, 0);
        for r in self.routes() {
            let id = stems(&s(r, "id").replace('-', " "));
            let n =
                stems(s(r, "work")).iter().filter(|w| t.contains(w)).count() + 2 * id.iter().filter(|w| t.contains(w)).count();
            if n > score {
                (best, score) = (Some(r), n);
            }
        }
        Ok(match best {
            Some(r) => (r.clone(), format!("matched route \"{}\" by work words", s(r, "id"))),
            None => (
                self.routes().iter().find(|r| s(r, "id") == "feature").cloned().ok_or("no route \"feature\"")?,
                "no match; default route \"feature\"".into(),
            ),
        })
    }
    /// spec: route-id | "describe:<work>" | "<model>/<effort>"
    fn resolve(&self, spec: &str, floors: &[String]) -> Res<Setting> {
        let (route, mut alias, mut effort, why) = if spec.get(..9).is_some_and(|p| p.eq_ignore_ascii_case("describe:")) {
            let (r, why) = self.pick(&spec[9..])?;
            (Some(s(&r, "id").to_string()), s(&r, "model").to_string(), s(&r, "effort").to_string(), why)
        } else if spec.contains('/') {
            let mut it = spec.split('/');
            let (m, e) = (it.next().unwrap_or(""), it.next().unwrap_or(""));
            let alias = self.to_alias(m).ok_or(format!("unknown model \"{m}\""))?;
            if !has_str(self.efforts(), e) {
                let known: Vec<&str> = self.efforts().iter().filter_map(Value::as_str).collect();
                return Err(format!("unknown effort \"{e}\" (known: {})", known.join(", ")));
            }
            (None, alias, e.to_string(), "explicit model/effort".to_string())
        } else {
            let r = self.routes().iter().find(|x| s(x, "id") == spec).ok_or_else(|| {
                let known: Vec<&str> = self.routes().iter().map(|x| s(x, "id")).collect();
                format!("unknown route \"{spec}\" (known: {})", known.join(", "))
            })?;
            (
                Some(s(r, "id").to_string()),
                s(r, "model").to_string(),
                s(r, "effort").to_string(),
                format!("route \"{}\": {}", s(r, "id"), s(r, "work")),
            )
        };
        let mut applied: Vec<&str> = Vec::new();
        for id in floors {
            let (m, e) = self.floor_min(id).ok_or(format!("unknown floor \"{id}\""))?;
            let mut up = false;
            if mod_rank(&alias) < mod_rank(&m) {
                alias = m;
                up = true;
            }
            if self.eff_rank(&effort) < self.eff_rank(&e) {
                effort = e;
                up = true;
            }
            if up && !applied.contains(&id.as_str()) {
                applied.push(id);
            }
        }
        let mapped = self.remap(&alias);
        let mut notes = vec![why];
        if !applied.is_empty() {
            notes.push(format!("raised to {alias}/{effort} by floor {}", applied.join(", ")));
        }
        if mapped != alias {
            notes.push(format!("{alias} remapped to {mapped} on this machine"));
        }
        let model = self.models().get(&mapped).map(|m| s(m, "id").to_string()).ok_or(format!("unknown model \"{mapped}\""))?;
        Ok(Setting { route, alias: mapped, effort, model, reason: notes.join("; ") })
    }
    fn matches(&self, alias: &str, effort_expected: &str, model: &str, effort: &str) -> bool {
        self.to_alias(model).is_some_and(|a| self.remap(&a) == alias && effort == effort_expected)
    }
}
/// The setting of the session that makes the call: the newest assistant entry in the last 512 KiB of its transcript.
/// The Claude app starts a session at most at the caller's model and effort, and lowers a higher one without a word.
const TAIL: u64 = 524288;
fn caller_of(rt: &Router, file: Option<&Value>) -> Option<(String, Option<String>)> {
    use std::io::{Read, Seek, SeekFrom};
    let file = file.and_then(Value::as_str).filter(|f| !f.is_empty())?;
    let mut f = std::fs::File::open(file).ok()?;
    let size = f.metadata().ok()?.len();
    let n = size.min(TAIL);
    f.seek(SeekFrom::Start(size - n)).ok()?;
    let mut buf = Vec::with_capacity(n as usize);
    f.take(n).read_to_end(&mut buf).ok()?;
    let mut text = String::from_utf8_lossy(&buf).into_owned();
    if n < size {
        if let Some(i) = text.find('\n') {
            text = text[i + 1..].to_string();
        }
    }
    // set_session_model / set_session_effort on "self" in or after the newest assistant record change the setting;
    // a call whose result is an error (the user said no) does not
    let mut sets: Vec<(bool, Option<String>)> = Vec::new(); // (is model, value), oldest first
    let mut failed: Vec<String> = Vec::new();
    for l in text.split('\n').rev() {
        let Ok(o) = serde_json::from_str::<Value>(l) else { continue };
        let ty = o.get("type").and_then(Value::as_str);
        let parts: &[Value] = o.get("message").and_then(|m| m.get("content")).and_then(Value::as_array).map_or(&[], Vec::as_slice);
        if ty == Some("user") {
            for p in parts {
                if p.get("type").and_then(Value::as_str) == Some("tool_result") && p.get("is_error").and_then(Value::as_bool) == Some(true) {
                    if let Some(id) = p.get("tool_use_id").and_then(Value::as_str).filter(|i| !i.is_empty()) {
                        failed.push(id.to_string());
                    }
                }
            }
            continue;
        }
        if ty != Some("assistant") {
            continue;
        }
        for p in parts.iter().rev() {
            let name = p.get("name").and_then(Value::as_str).unwrap_or("");
            if p.get("type").and_then(Value::as_str) != Some("tool_use") || !(name.ends_with("set_session_model") || name.ends_with("set_session_effort")) {
                continue;
            }
            let Some(ti) = p.get("input") else { continue };
            let id = p.get("id").and_then(Value::as_str).unwrap_or("");
            if ti.get("session_id").and_then(Value::as_str) == Some("self") && !failed.iter().any(|f| f == id) {
                let v = ["model", "effort", "value"].iter().filter_map(|k| ti.get(*k)).find(|v| !v.is_null());
                sets.insert(0, (name.ends_with("model"), v.and_then(Value::as_str).map(String::from)));
            }
        }
        if let Some(a) = o.get("message").and_then(|m| m.get("model")).and_then(Value::as_str).and_then(|m| rt.to_alias(m)) {
            let mut alias = a;
            let mut effort = o.get("effort").and_then(Value::as_str).filter(|e| has_str(rt.efforts(), e)).map(String::from);
            for (is_model, v) in &sets {
                let Some(v) = v else { continue };
                if *is_model {
                    if let Some(n) = rt.to_alias(v) {
                        alias = n;
                    }
                } else if has_str(rt.efforts(), v) {
                    effort = Some(v.clone());
                }
            }
            return Some((alias, effort));
        }
    }
    None
}
fn mod_rank(a: &str) -> i64 {
    MODEL_ORDER.iter().position(|x| *x == a).map_or(-1, |i| i as i64)
}
fn stems(text: &str) -> Vec<String> {
    const STOP: &[&str] =
        &["with", "from", "that", "this", "into", "than", "then", "first", "work", "fix", "add", "make", "change"];
    let mut out: Vec<String> = Vec::new();
    let low = text.to_lowercase();
    for w in low.split(|c: char| !c.is_ascii_lowercase()).filter(|w| w.len() >= 4 && !STOP.contains(w)) {
        let w = w[..w.len().min(5)].to_string();
        if !out.contains(&w) {
            out.push(w);
        }
    }
    out
}

// ---------- log ----------
fn project_root(cwd: &str) -> String {
    let start = js::resolve(cwd, "");
    let mut d = start.clone();
    loop {
        if env::exists(&format!("{d}/.git")) {
            return d;
        }
        let up = js::dirname(&d);
        if up == d {
            return start;
        }
        d = up;
    }
}
/// Never fails: a log failure must not stop work.
fn log_route(cwd: &str, program: Option<&str>, label: &str, model: &str, effort: &str, reason: &str) {
    let root = PathBuf::from(project_root(cwd));
    let file = match program {
        Some(p) => root.join(".claude").join("tasks").join(p).join("routing.log"),
        None => root.join(".claude").join("routing.log"),
    };
    let reason = Re::new(r"\s*\n\s*", "").replace_all(reason, " ");
    if append(&file, &format!("{} | {label} | {model}/{effort} | {reason}\n", env::iso(env::now_ms()))).is_err() {
        return;
    }
    let git = root.join(".git");
    if program.is_none() && git.is_dir() {
        let ex = git.join("info").join("exclude");
        if !env::read_text(&ex).contains(".claude/routing.log") {
            let _ = append(&ex, "\n.claude/routing.log\n");
        }
    }
}
pub(crate) fn append(file: &Path, text: &str) -> std::io::Result<()> {
    use std::io::Write;
    if let Some(d) = file.parent() {
        std::fs::create_dir_all(d)?;
    }
    std::fs::OpenOptions::new().create(true).append(true).open(file)?.write_all(text.as_bytes())
}

/// `key: value` on its own line (list markers allowed), the value up to `|`.
fn line(text: &str, key: &str) -> Option<String> {
    let re = Re::new(&format!(r"^[\s>*-]*{key}:[ \t]*([^\n|]+)"), "im");
    re.captures(text).and_then(|c| c[1].clone()).map(|v| js::trim(&v).to_string())
}
fn matched(re: &str, flags: &str, text: &str) -> Option<String> {
    Re::new(re, flags).captures(text).and_then(|c| c[0].clone())
}
fn unpunct(v: &str) -> String {
    v.trim_end_matches(['.', ',', ';', ':', '!', '?']).to_string()
}

/// The answer to one hook input. Err: an internal error, which fails open.
pub fn run(input: &Value, kit: &str) -> Res<Output> {
    let tool = js::first(input, &["tool_name"]);
    let null = json!({});
    let ti = input.get("tool_input").filter(|v| truthy(Some(v))).unwrap_or(&null);
    let session = tool.ends_with("start_session");
    if !session && tool != "Agent" && tool != "Task" {
        return Ok(Output::default());
    }
    let kind = if session { "session" } else { "agent" };
    let Some(routing) = env::routing().filter(|r| r.get("routes").is_some()) else {
        return Ok(Output::default());
    };
    let rt = Router { routing, cfg: env::local_config() };
    let cwd = match input.get("cwd") {
        Some(v) if truthy(Some(v)) => v.as_str().ok_or("cwd is not a string")?.to_string(),
        _ => std::env::current_dir().map_err(|e| e.to_string())?.to_string_lossy().into_owned(),
    };
    let get = |k: &str| ti.get(k).filter(|v| truthy(Some(v))).map(js::string).unwrap_or_default();
    let set = |k: &str| truthy(ti.get(k));
    let (ti_model, ti_effort) = (get("model"), get("effort"));

    // text that names the route: the prompt, then the brief the prompt names
    let mut text = ["prompt", "background"]
        .iter()
        .map(|k| get(k))
        .filter(|v| !v.is_empty())
        .collect::<Vec<_>>()
        .join("\n")
        .replace("\r\n", "\n")
        .replace(['\r', '\u{2028}', '\u{2029}'], "\n");
    let brief = Re::new(r"docs/programs/([\w.-]+)/briefs/([\w.-]+)\.md", "").captures(&text);
    let mut program = line(&text, "Program").and_then(|p| matched(r"^[\w-]+", "", &p));
    if let Some(b) = brief {
        program = program.or_else(|| b[1].clone());
        let body = env::read_text(Path::new(&js::resolve(&cwd, b[0].as_deref().unwrap_or(""))));
        text.push('\n');
        text.push_str(&js::slice(&body, 20000).replace("\r\n", "\n").replace(['\r', '\u{2028}', '\u{2029}'], "\n"));
    }
    // a value may end a sentence ("Route: architecture."): strip trailing punctuation
    let route_val =
        line(&text, "Route").and_then(|v| matched(r"^[a-z][\w./-]*", "i", &v)).map(|v| unpunct(&v)).filter(|v| !v.is_empty());
    let known = rt.floor_ids();
    let floors: Vec<String> = Re::new(r"[,\s]+", "")
        .split(&line(&text, "Floor").unwrap_or_default())
        .iter()
        .map(|f| unpunct(f))
        .filter(|f| known.contains(f))
        .collect();
    let inherit = route_val.as_deref() == Some("inherit");
    let (mut expected, mut route_err) = (None::<Setting>, None::<String>);
    if let Some(v) = route_val.as_deref().filter(|_| !inherit) {
        match rt.resolve(v, &floors) {
            Ok(x) => expected = Some(x),
            Err(e) => route_err = Some(e),
        }
    }

    let name = ["title", "description", "name", "subagent_type"]
        .iter()
        .map(|k| get(k))
        .find(|v| !v.is_empty())
        .unwrap_or_else(|| "-".into());
    let label = format!("{kind}:{}", js::slice(&name, 60));
    let or_dash = |v: &str| if v.is_empty() { "-".to_string() } else { v.to_string() };
    let log = |verdict: &str, model: &str, effort: &str, why: &str| {
        log_route(&cwd, program.as_deref(), &label, &or_dash(model), &or_dash(effort), &format!("{verdict}: {why}"))
    };
    let suggestion = || -> Res<Setting> {
        if let Some(x) = &expected {
            return Ok(x.clone());
        }
        // a session with no route gets sonnet/medium; only a subagent is matched by its work words
        let pick = match route_val.as_deref().filter(|_| !inherit && route_err.is_none()) {
            Some(v) => v.to_string(),
            None if session => "sonnet/medium".to_string(),
            None => {
                let about = ["prompt", "description"].iter().map(|k| get(k)).find(|v| !v.is_empty()).unwrap_or_default();
                format!("describe:{} {}", get("title"), js::slice(&about, 300))
            }
        };
        rt.resolve(&pick, &floors)
    };
    let block = |why: String, model: &str, effort: &str, extra: &str| -> Res<Output> {
        let s = suggestion()?;
        log("BLOCK", model, effort, &why);
        let id = s.route.as_ref().map_or("(explicit)".to_string(), |r| format!("\"{r}\""));
        let arg = s.route.clone().unwrap_or_else(|| format!("{}/{}", s.model, s.effort));
        Ok(Output {
            code: 2,
            out: String::new(),
            err: format!(
                "foreman routing: BLOCKED {tool}: {why}\nUse route {id}: model {}, effort {}.\n({})\n{extra}Add the line \"Route: {arg}\" to the prompt. Check: node {} {arg}\n",
                s.model, s.effort, s.reason, Path::new(kit).join("scripts").join("route.mjs").display()
            ),
        })
    };
    // fill, do not block: return the whole input with the missing fields set
    let fill = |fields: Vec<(&str, String)>, why: String| -> Res<Output> {
        let field =
            |k: &str| fields.iter().find(|f| f.0 == k).map(|f| f.1.clone()).filter(|v| !v.is_empty()).unwrap_or_else(|| get(k));
        log("FILL", &field("model"), &field("effort"), &why);
        let mut updated = ti.as_object().cloned().unwrap_or_default();
        for (k, v) in &fields {
            updated.insert(k.to_string(), Value::String(v.clone()));
        }
        let out = json!({ "hookSpecificOutput": { "hookEventName": "PreToolUse", "permissionDecision": "allow", "permissionDecisionReason": format!("Foreman routing: {why}."), "updatedInput": updated } });
        Ok(Output { code: 0, out: out.to_string(), err: String::new() })
    };
    let pass = |model: &str, effort: &str, why: &str| -> Res<Output> {
        log("ALLOW", model, effort, why);
        Ok(Output::default())
    };
    if let Some(e) = &route_err {
        return block(e.clone(), &ti_model, &ti_effort, "");
    }
    let from = |s: &Setting| s.route.as_ref().map_or("the routing table".to_string(), |r| format!("route \"{r}\""));
    let route_name = route_val.clone().unwrap_or_default();

    if session {
        // not a new run: an offer card (title only), a started proposal, or a cloud run
        if set("proposal_id") || !set("prompt") || ti.get("target").and_then(Value::as_str) == Some("cloud") {
            return Ok(Output::default());
        }
        if ti.get("context").and_then(Value::as_str) == Some("fork") {
            return pass("inherit", "inherit", "fork inherits the parent model and effort");
        }
        if inherit && Re::new(r"Reason:\s*\S", "i").test(&text) && !set("model") && !set("effort") {
            return pass("inherit", "inherit", "Route: inherit");
        }
        let caller = caller_of(&rt, input.get("transcript_path"));
        let er = |e: &str| rt.eff_rank(e);
        let too_high = |alias: &str, model: &str, effort: &str| -> Res<Output> {
            let (ca, ce) = caller.clone().unwrap_or_default();
            block(
                format!(
                    "{}/{effort} is above this session's setting ({ca}/{}): the Claude app would start it lower",
                    rt.remap(alias),
                    ce.unwrap_or_else(|| "effort unknown".into())
                ),
                model,
                effort,
                "A coordinator runs on the highest model and effort its sessions need. Raise this session first (set_session_model and set_session_effort with session_id \"self\", or /model; the app asks the user), then start it again.\n",
            )
        };
        // keep what the call set; take the rest from the route (no route: sonnet/medium), raised to any named floor
        let s = if set("model") && set("effort") { None } else { Some(suggestion()?) };
        let mut model = if set("model") { ti_model.clone() } else { s.as_ref().map(|x| x.model.clone()).unwrap_or_default() };
        let mut effort = if set("effort") { ti_effort.clone() } else { s.as_ref().map(|x| x.effort.clone()).unwrap_or_default() };
        let Some(a0) = rt.to_alias(&model) else {
            return block(format!("unknown model \"{model}\""), &model, &effort, "");
        };
        if !has_str(rt.efforts(), &effort) {
            return block(format!("unknown effort \"{effort}\""), &model, &effort, "");
        }
        if s.is_none() {
            let low = rt.below_floors(&a0, &effort, &floors);
            if !low.is_empty() {
                return block(format!("{a0}/{effort} is below the {} floor", low.join(", ")), &model, &effort, "");
            }
            if let Some(x) = &expected {
                if !rt.matches(&x.alias, &x.effort, &model, &effort) {
                    return block(
                        format!("call {a0}/{effort} does not match route \"{route_name}\" ({}/{})", x.alias, x.effort),
                        &model,
                        &effort,
                        "",
                    );
                }
            }
        } else if !rt.below_floors(&a0, &effort, &floors).is_empty() {
            let up = rt.resolve(&format!("{a0}/{effort}"), &floors)?;
            model = if set("model") && up.alias == a0 { ti_model.clone() } else { up.model };
            effort = up.effort;
        }
        let mut notes: Vec<String> = Vec::new();
        let mut alias = rt.to_alias(&model).unwrap_or_default();
        // a session does real work: at least Sonnet, unless its route is a small helper route (light, intake)
        if rt.remap(&alias) == "haiku" && expected.as_ref().map(|x| x.alias.as_str()) != Some("haiku") {
            alias = "sonnet".into();
            model = rt.id_of(&alias);
            notes.push("raised to sonnet: a session needs at least Sonnet unless its route is light or intake".into());
        }
        if let Some((ca, ce)) = &caller {
            if mod_rank(&rt.remap(&alias)) > mod_rank(ca) {
                return too_high(&alias, &model, &effort);
            }
            if let Some(ce) = ce.as_deref().filter(|ce| er(&effort) > er(ce)) {
                // only a default effort may drop to the caller's; a set effort, a route or a floor is a need
                if set("effort") || (route_val.is_some() && !inherit) || !floors.is_empty() {
                    return too_high(&alias, &model, &effort);
                }
                effort = ce.to_string();
                notes.push(format!("effort capped at this session's effort, {ce}"));
            }
        }
        if s.is_none() && notes.is_empty() {
            let why = if expected.is_some() { format!("matches route \"{route_name}\"") } else { "valid model and effort".into() };
            return pass(&model, &effort, &why);
        }
        let got = [
            if set("model") { String::new() } else { format!("model {model}") },
            if set("effort") { String::new() } else { format!("effort {effort}") },
        ]
        .into_iter()
        .filter(|x| !x.is_empty())
        .collect::<Vec<_>>()
        .join(" and ");
        let head = match &s {
            Some(x) if !got.is_empty() => format!("filled {got} from {}", from(x)),
            _ => "checked the call".to_string(),
        };
        let tail: String = notes.iter().map(|n| format!("; {n}")).collect();
        return fill(vec![("model", model), ("effort", effort)], format!("{head}{tail}"));
    }

    // Agent / Task. This tool cannot set effort: kit agents carry it in their frontmatter.
    let st = get("subagent_type");
    if st == "fork" {
        return pass("inherit", "inherit", "fork inherits the parent model and effort");
    }
    let short = st.strip_prefix("foreman:").unwrap_or(&st);
    let kit_route = rt.routes().iter().find(|r| has_str(arr(r, "agents"), short)).cloned();
    if let Some(k) = kit_route.filter(|_| st.starts_with("foreman:") || !st.contains(':')) {
        let effort = s(&k, "effort");
        let model = if set("model") { ti_model.clone() } else { s(&k, "model").to_string() };
        let Some(alias) = rt.to_alias(&model) else {
            return block(format!("unknown model \"{model}\""), &model, effort, "");
        };
        let low = rt.below_floors(&alias, effort, &floors);
        if !low.is_empty() {
            let up = rt.resolve(&format!("{alias}/{effort}"), &floors)?;
            let why = format!("kit agent {st} raised to {}/{} for the {} floor", up.alias, up.effort, low.join(", "));
            return fill(vec![("model", up.alias), ("effort", up.effort)], why);
        }
        if let Some(x) = &expected {
            if !rt.matches(&x.alias, &x.effort, &model, effort) {
                return block(
                    format!("kit agent {st} runs {alias}/{effort}; route \"{route_name}\" needs {}/{}", x.alias, x.effort),
                    &model,
                    effort,
                    "The Agent tool cannot raise effort. Use start_session with model and effort. If you cannot start a session, tell the user and wait; do not drop the Route line.\n",
                );
            }
        }
        return pass(&model, effort, &format!("kit agent {st} (route \"{}\")", s(&k, "id")));
    }
    let worker = if st.is_empty() { "general-purpose" } else { &st };
    if !set("model") || (!floors.is_empty() && !set("effort")) {
        let sug = suggestion()?;
        let a0 = if set("model") { rt.to_alias(&ti_model) } else { Some(sug.alias.clone()) };
        let Some(a0) = a0 else {
            return block(format!("unknown model \"{ti_model}\""), &ti_model, "", "");
        };
        if floors.is_empty() {
            let model = if set("model") { ti_model.clone() } else { sug.alias.clone() };
            return fill(
                vec![("model", model)],
                format!("filled model {} for a {worker} subagent from {}", sug.alias, from(&sug)),
            );
        }
        let effort = if set("effort") { ti_effort.clone() } else { sug.effort.clone() };
        let up = rt.resolve(&format!("{a0}/{effort}"), &floors)?;
        let model = if set("model") && up.alias == a0 { ti_model.clone() } else { up.alias.clone() };
        let why = format!("set {}/{} for the {} floor", up.alias, up.effort, floors.join(", "));
        return fill(vec![("model", model), ("effort", up.effort)], why);
    }
    let Some(alias) = rt.to_alias(&ti_model) else {
        return block(format!("unknown model \"{ti_model}\""), &ti_model, "", "");
    };
    if !floors.is_empty() && !rt.below_floors(&alias, &ti_effort, &floors).is_empty() {
        let e = if set("effort") { ti_effort.clone() } else { "undefined".into() };
        return block(format!("{alias}/{e} is below the {} floor", floors.join(", ")), &ti_model, &ti_effort, "");
    }
    if let Some(x) = &expected {
        if !rt.matches(&x.alias, "*", &ti_model, "*") {
            return block(format!("model {alias} does not match route \"{route_name}\" ({})", x.alias), &ti_model, "", "");
        }
    }
    pass(&ti_model, "inherited", &format!("model set; effort inherited from the parent ({worker})"))
}
