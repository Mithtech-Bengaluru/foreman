//! Runs the kit's scripts on the bundled Node and holds the Foreman process.

use crate::logic;
use std::io::{BufRead, BufReader, Read};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::{mpsc, OnceLock};
use std::time::{Duration, Instant};

/// The pinned Node shipped beside the app's own program (`externalBin`). Never `node` from PATH (ADR-002).
pub fn node() -> PathBuf {
    let name = if cfg!(windows) { "foreman-node.exe" } else { "foreman-node" };
    std::env::current_exe().ok().and_then(|e| e.parent().map(|d| d.join(name))).unwrap_or_else(|| name.into())
}

/// PATH for the kit's scripts; asks the login shell once.
pub fn search_path() -> &'static str {
    static PATH: OnceLock<String> = OnceLock::new();
    PATH.get_or_init(|| {
        let current = std::env::var("PATH").unwrap_or_default();
        if cfg!(windows) {
            return current;
        }
        let home = std::env::var_os("HOME").map(PathBuf::from).unwrap_or_default();
        logic::merge_path(&current, &login_path().unwrap_or_default(), &home)
    })
}

fn login_path() -> Option<String> {
    let shell = std::env::var("SHELL").ok()?;
    let (tx, rx) = mpsc::channel();
    std::thread::spawn(move || {
        let out = Command::new(shell)
            .args(["-ilc", "printf '\\n@path %s\\n' \"$PATH\""])
            .stdin(Stdio::null())
            .stderr(Stdio::null())
            .output();
        let _ = tx.send(out);
    });
    let out = rx.recv_timeout(Duration::from_secs(5)).ok()?.ok()?;
    String::from_utf8_lossy(&out.stdout).lines().find_map(|l| l.strip_prefix("@path ").map(str::to_string))
}

pub fn command(script: &Path) -> Command {
    let mut c = Command::new(node());
    c.arg(script).env("PATH", search_path());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        c.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    }
    c
}

/// Runs a script and hands every output line (stdout and stderr) to `line`.
pub fn run_lines(mut c: Command, line: impl Fn(&str) + Send + Sync + 'static) -> Result<bool, String> {
    let mut child = c
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("Node did not start: {e}"))?;
    let err = child.stderr.take();
    let line = std::sync::Arc::new(line);
    let line2 = line.clone();
    let errors = std::thread::spawn(move || each_line(err, |l| line2(l)));
    each_line(child.stdout.take(), |l| line(l));
    let _ = errors.join();
    child.wait().map(|s| s.success()).map_err(|e| e.to_string())
}

fn each_line(from: Option<impl Read>, mut f: impl FnMut(&str)) {
    let Some(from) = from else { return };
    for l in BufReader::new(from).split(b'\n') {
        let Ok(l) = l else { break };
        f(String::from_utf8_lossy(&l).trim_end());
    }
}

/// A free port, for a kit older than `foreman.mjs --port 0`.
fn free_port() -> u16 {
    std::net::TcpListener::bind(("127.0.0.1", 0)).and_then(|l| l.local_addr()).map(|a| a.port()).unwrap_or(4388)
}

pub struct Foreman {
    child: Child,
    pub url: String,
}

impl Foreman {
    /// Starts Foreman of the kit in `kit_dir` and waits for its address. `log` gets all it prints.
    pub fn start(kit_dir: &Path, tonaldepth: &Path, log: impl Fn(&str) + Send + Sync + 'static) -> Result<Self, String> {
        let script = kit_dir.join("kit").join("foreman.mjs");
        let text = std::fs::read_to_string(&script).map_err(|e| format!("{}: {e}", script.display()))?;
        let port = if text.contains("server.address()") { 0 } else { free_port() };
        let mut c = command(&script);
        c.args(["--no-open", "--exit-on-stdin-close", "--port", &port.to_string()])
            .env("FOREMAN_TONALDEPTH", tonaldepth)
            .env("FOREMAN_APP", "1");
        let mut child = c
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .spawn()
            .map_err(|e| format!("Node did not start: {e}"))?;
        let (tx, rx) = mpsc::channel::<Result<String, String>>();
        let log = std::sync::Arc::new(log);
        let (out, err, log2, tx2) = (child.stdout.take(), child.stderr.take(), log.clone(), tx.clone());
        std::thread::spawn(move || {
            each_line(out, |l| match logic::foreman_url(l) {
                Some(u) => {
                    let _ = tx.send(Ok(u));
                }
                None => log(l),
            });
        });
        std::thread::spawn(move || {
            let mut first = String::new();
            each_line(err, |l| {
                if first.is_empty() {
                    first = l.to_string();
                }
                log2(l);
            });
            let _ = tx2.send(Err(if first.is_empty() { "Foreman stopped before it was ready.".into() } else { first }));
        });
        match rx.recv_timeout(Duration::from_secs(30)) {
            Ok(Ok(url)) => Ok(Self { child, url }),
            other => {
                let _ = child.kill();
                let _ = child.wait();
                Err(match other {
                    Ok(Err(e)) => e,
                    _ => "Foreman did not answer within 30 seconds.".into(),
                })
            }
        }
    }

    pub fn running(&mut self) -> bool {
        matches!(self.child.try_wait(), Ok(None))
    }

    /// Closes its input so Foreman stops its own scripts, then kills it if it stays.
    pub fn stop(mut self) {
        drop(self.child.stdin.take());
        let until = Instant::now() + Duration::from_secs(2);
        while Instant::now() < until {
            if !self.running() {
                return;
            }
            std::thread::sleep(Duration::from_millis(50));
        }
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}
