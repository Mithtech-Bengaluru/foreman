//! KA-11: start time, foreman-hook against the Node hooks. Needs node on PATH. Prints; it asserts nothing about speed.
//!   cargo test --release -p hook --test timing -- --ignored --nocapture
use std::io::Write;
use std::path::Path;
use std::process::{Command, Stdio};
use std::time::Instant;

fn median(mut run: impl FnMut()) -> f64 {
    let mut ms: Vec<f64> = (0..21)
        .map(|_| {
            let t = Instant::now();
            run();
            t.elapsed().as_secs_f64() * 1000.0
        })
        .collect();
    ms.sort_by(f64::total_cmp);
    ms[10]
}

#[test]
#[ignore = "a measurement, not a check"]
fn start_times() {
    let kit = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../kit");
    let home = std::env::temp_dir().join(format!("foreman-timing-{}", std::process::id()));
    let cases = [
        ("guard", r#"{"tool_name":"Bash","tool_input":{"command":"cargo test 2>&1 | tail -5"}}"#),
        ("route-guard", r#"{"tool_name":"Agent","tool_input":{"subagent_type":"fork"}}"#),
        ("session-start", "{}"),
    ];
    println!("hook | Node ms | foreman-hook ms (median of 21)");
    for (hook, input) in cases {
        let time = |program: &str, arg: &Path| {
            median(|| {
                let mut child = Command::new(program)
                    .arg(arg)
                    .env("CLAUDE_CONFIG_DIR", &home)
                    .env("CLAUDE_PLUGIN_ROOT", &kit)
                    .env("FOREMAN_NO_BACKGROUND", "1")
                    .stdin(Stdio::piped())
                    .stdout(Stdio::null())
                    .stderr(Stdio::null())
                    .spawn()
                    .expect("start");
                child.stdin.take().expect("stdin").write_all(input.as_bytes()).expect("write");
                assert!(child.wait().expect("wait").success(), "{program} {hook}");
            })
        };
        let node = time("node", &kit.join("hooks").join(format!("{hook}.mjs")));
        let rust = time(env!("CARGO_BIN_EXE_foreman-hook"), Path::new(hook));
        println!("{hook} | {node:.1} | {rust:.1}");
    }
    let _ = std::fs::remove_dir_all(home);
}
