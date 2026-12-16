//! What the Node parity run (kit/tests/run.mjs) cannot show: that every rule compiles, and the small helpers.
use kit_core::{env, js, stale};

fn sources(v: &serde_json::Value, out: &mut Vec<String>) {
    match v {
        serde_json::Value::Object(o) => {
            for (k, x) in o {
                if ["re", "secretPathAllow", "devSitePattern", "rmSafeTargets", "keyName"].contains(&k.as_str()) {
                    out.extend(x.as_str().map(String::from));
                }
                sources(x, out);
            }
        }
        serde_json::Value::Array(a) => a.iter().for_each(|x| sources(x, out)),
        _ => {}
    }
}

#[test]
fn every_rule_compiles() {
    let rules: serde_json::Value = serde_json::from_str(include_str!("../../../../kit/hooks/guard-rules.json")).unwrap();
    let mut all = Vec::new();
    sources(&rules, &mut all);
    assert!(all.len() > 15, "rules not found: {}", all.len());
    for src in all {
        assert!(!matches!(*js::Re::new(&src, "i"), js::Re::Broken), "does not compile: {src}");
    }
}

#[test]
fn javascript_classes_stay_ascii_and_space_stays_wide() {
    assert!(!js::has(r"^\w+$", "é"));
    assert!(js::has(r"cat\s+x", "cat\u{a0}x"));
    assert!(js::has(r"\bgit\b", "égit "));
    // fancy-regex: a look-ahead with a word boundary
    assert!(js::has(r"\.env(?!\.example)\b", "a.env x") && !js::has(r"\.env(?!\.example)\b", "a.env.example"));
    assert!(!js::has_i("^k$", "\u{212A}"));
}

#[test]
fn times_round_trip() {
    let ms = env::parse_iso("2026-12-16T01:02:03.004Z").unwrap();
    assert_eq!(env::iso(ms), "2026-12-16T01:02:03.004Z");
    assert_eq!(env::parse_iso("2026-12-16T06:32:03+05:30"), env::parse_iso("2026-12-16T01:02:03Z"));
    assert_eq!(env::parse_iso("yesterday"), None);
}

#[cfg(unix)]
#[test]
fn paths_resolve_like_node() {
    assert_eq!(js::resolve("/a/b", "../c/./d"), "/a/c/d");
    assert_eq!(js::resolve("/a", "/x//y/"), "/x/y");
    assert_eq!(js::dirname("/a/b/c"), "/a/b");
    assert_eq!(js::basename("/a/b/"), "b");
}

#[test]
fn globs() {
    assert!(env::glob("**/node_modules/**", "/p/node_modules/a/i.js"));
    assert!(env::glob("lib/{a,b}/*.js", "lib/b/x.js") && !env::glob("lib/{a,b}/*.js", "lib/c/x.js"));
}

#[test]
fn a_lone_surrogate_still_parses() {
    assert!(env::parse(r#"{"c":"cat .env \ud800"}"#).is_some());
}

#[test]
fn this_build_matches_the_kit_it_came_from() {
    let kit = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../kit");
    assert_eq!(stale(&kit), Vec::<&str>::new());
}
