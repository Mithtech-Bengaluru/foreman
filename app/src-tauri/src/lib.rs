//! Foreman desktop shell: the windows, the tray and the first run. The kit's logic stays in its scripts
//! (`install.mjs --from-app`, `foreman.mjs`, `programs.mjs`); Tauri commands here only call them.

mod kit;
mod logic;
mod updates;

use crate::logic::{Settings, Waiting};
use serde::Serialize;
use std::io::Write;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use std::time::Duration;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::TrayIconBuilder;
use tauri::webview::{NewWindowResponse, WebviewWindowBuilder};
use tauri::{AppHandle, Emitter, Manager, RunEvent, WebviewUrl, WebviewWindow, WindowEvent};

const TRAY: &str = "kit";

/// What the app's own page shows: `starting`, `setup` or `error`.
#[derive(Debug, Clone, Default, Serialize)]
struct Panel {
    view: &'static str,
    title: String,
    detail: String,
}

struct Shell {
    settings_file: PathBuf,
    log_file: PathBuf,
    bundled: PathBuf,
    tonaldepth: PathBuf,
    settings: Mutex<Settings>,
    foreman: Mutex<Option<kit::Foreman>>,
    panel: Mutex<Panel>,
    /// The last check's answer; the update page asks for it, since it may open after the event was sent.
    update: Mutex<Option<UpdateAnswer>>,
    installing: AtomicBool,
    tray_on: AtomicBool,
}

impl Shell {
    fn log(&self, line: &str) {
        let at = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0);
        if let Ok(mut f) = std::fs::OpenOptions::new().create(true).append(true).open(&self.log_file) {
            let _ = writeln!(f, "{at} {line}");
        }
    }

    fn save(&self) {
        let s = self.settings.lock().unwrap().clone();
        if let Err(e) = s.save(&self.settings_file) {
            self.log(&format!("settings not saved: {e}"));
        }
    }

    fn stop_foreman(&self) {
        let running = self.foreman.lock().unwrap().take();
        if let Some(f) = running {
            f.stop();
        }
    }

    /// The bundled kit's installer, which decides between a clone and the app's own copy (ADR-001).
    fn installer(&self, args: &[String]) -> std::process::Command {
        let mut c = kit::command(&self.bundled.join("kit").join("install.mjs"));
        c.arg("--from-app").args(args);
        c
    }

    fn version_in(dir: &std::path::Path) -> String {
        std::fs::read_to_string(dir.join("kit").join("VERSION")).unwrap_or_default().trim().to_string()
    }
}

fn shell(app: &AppHandle) -> tauri::State<'_, Shell> {
    app.state::<Shell>()
}

/// A window on one of the app's own pages.
fn local_window(app: &AppHandle, label: &str, title: &str, size: (f64, f64)) {
    if let Some(w) = app.get_webview_window(label) {
        let _ = w.show();
        let _ = w.set_focus();
        return;
    }
    let page = WebviewUrl::App(format!("index.html#{label}").into());
    if let Err(e) = WebviewWindowBuilder::new(app, label, page).title(title).inner_size(size.0, size.1).center().build() {
        shell(app).log(&format!("window {label}: {e}"));
    }
}

fn set_panel(app: &AppHandle, view: &'static str, title: &str, detail: &str) {
    let p = Panel { view, title: title.into(), detail: detail.into() };
    shell(app).log(&format!("{view}: {title} {detail}"));
    *shell(app).panel.lock().unwrap() = p.clone();
    local_window(app, "panel", "Foreman", (760.0, 680.0));
    let _ = app.emit_to("panel", "panel", p);
}

/// The Foreman window. `fragment` picks a Foreman screen, such as `work`.
fn show_foreman(app: &AppHandle, url: &str, fragment: &str) {
    let full = if fragment.is_empty() { url.to_string() } else { format!("{url}#{fragment}") };
    let Ok(target) = tauri::Url::parse(&full) else { return };
    if let Some(w) = app.get_webview_window("main") {
        let same_start = w.url().map(|u| u.port() == target.port()).unwrap_or(false);
        if !fragment.is_empty() || !same_start {
            let _ = w.navigate(target);
        }
        let _ = w.show();
        let _ = w.set_focus();
        return;
    }
    let (width, height) = {
        let s = shell(app).settings.lock().unwrap().clone();
        (s.width, s.height)
    };
    let opener = app.clone();
    let built = WebviewWindowBuilder::new(app, "main", WebviewUrl::External(target))
        .title("Foreman")
        .inner_size(width, height)
        .on_navigation(|u| u.host_str() == Some("127.0.0.1"))
        // Foreman opens a program's review page with window.open
        .on_new_window(move |u, _features| {
            if u.host_str() == Some("127.0.0.1") {
                let app = opener.clone();
                let n = app.webview_windows().len();
                std::thread::spawn(move || {
                    let _ = WebviewWindowBuilder::new(&app, format!("review-{n}"), WebviewUrl::External(u))
                        .title("Foreman: review")
                        .inner_size(1100.0, 820.0)
                        .build();
                });
            }
            NewWindowResponse::Deny
        })
        .build();
    if let Err(e) = built {
        set_panel(app, "error", "The window did not open", &e.to_string());
    }
}

/// Starts Foreman when none runs, then shows it. Never call on the main thread.
fn open_foreman(app: &AppHandle, fragment: &str) {
    let s = shell(app);
    let Some(dir) = s.settings.lock().unwrap().usable_kit().map(PathBuf::from) else {
        return set_panel(app, "setup", "Set up this computer", "");
    };
    let url = {
        // held while starting, so two clicks start one Foreman
        let mut slot = s.foreman.lock().unwrap();
        if !slot.as_mut().is_some_and(kit::Foreman::running) {
            if app.get_webview_window("main").is_none() {
                set_panel(app, "starting", "Starting Foreman", "");
            }
            let logger = app.clone();
            match kit::Foreman::start(&dir, &s.tonaldepth, move |l| shell(&logger).log(l)) {
                Ok(f) => *slot = Some(f),
                Err(e) => {
                    drop(slot);
                    return set_panel(app, "error", "Foreman did not start", &e);
                }
            }
        }
        slot.as_ref().map(|f| f.url.clone()).unwrap_or_default()
    };
    show_foreman(app, &url, fragment);
    if let Some(w) = app.get_webview_window("panel") {
        let _ = w.close();
    }
}

fn open_in_background(app: &AppHandle, fragment: &'static str) {
    let app = app.clone();
    std::thread::spawn(move || open_foreman(&app, fragment));
}

/// First thing after start: the first run, or (after an app update) a newer kit copy, then Foreman.
fn boot(app: &AppHandle) {
    let s = shell(app);
    let settings = s.settings.lock().unwrap().clone();
    let Some(dir) = settings.usable_kit() else {
        return set_panel(app, "setup", "Set up this computer", "");
    };
    let own = app.path().home_dir().map(|h| h.join(".foreman").join("kit")).ok();
    if own.as_deref() == Some(dir) && crate::logic::newer(&Shell::version_in(&s.bundled), &Shell::version_in(dir)) {
        set_panel(app, "starting", "Updating the kit", "");
        let logger = app.clone();
        let done = kit::run_lines(s.installer(&["--update".into()]), move |l| shell(&logger).log(l));
        if done != Ok(true) {
            s.log("the kit update failed; Foreman starts with what is there");
        }
    }
    open_foreman(app, "");
}

fn open_path(app: &AppHandle, path: &std::path::Path) {
    let program = if cfg!(target_os = "macos") {
        "open"
    } else if cfg!(windows) {
        "explorer.exe"
    } else {
        "xdg-open"
    };
    if let Err(e) = std::process::Command::new(program).arg(path).spawn() {
        shell(app).log(&format!("could not open {}: {e}", path.display()));
    }
}

// ---------- tray ----------

fn tray_menu(app: &AppHandle, state: &Result<Waiting, String>) -> tauri::Result<Menu<tauri::Wry>> {
    let menu = Menu::new(app)?;
    match state {
        Ok(w) if w.lines.is_empty() => {
            menu.append(&MenuItem::with_id(app, "none", "Nothing waits for you", false, None::<&str>)?)?
        }
        Ok(w) => {
            for (i, line) in w.lines.iter().enumerate() {
                menu.append(&MenuItem::with_id(app, format!("work-{i}"), line, true, None::<&str>)?)?;
            }
        }
        Err(_) => {
            menu.append(&MenuItem::with_id(app, "none", "Could not read programs", false, None::<&str>)?)?;
            menu.append(&MenuItem::with_id(app, "log", "Open log", true, None::<&str>)?)?;
        }
    }
    menu.append(&PredefinedMenuItem::separator(app)?)?;
    menu.append(&MenuItem::with_id(app, "open", "Open Foreman", true, None::<&str>)?)?;
    menu.append(&MenuItem::with_id(app, "settings", "Settings…", true, None::<&str>)?)?;
    menu.append(&MenuItem::with_id(app, "update", "Check for updates", true, None::<&str>)?)?;
    menu.append(&MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?)?;
    Ok(menu)
}

/// `programs.mjs pending --json` of the bundled kit: the list is per computer, and an older clone has no `--json`.
fn read_waiting(app: &AppHandle) -> Result<Waiting, String> {
    let mut c = kit::command(&shell(app).bundled.join("kit").join("scripts").join("programs.mjs"));
    let out = c.args(["pending", "--json"]).output().map_err(|e| e.to_string())?;
    if !out.status.success() {
        return Err(String::from_utf8_lossy(&out.stderr).into_owned());
    }
    crate::logic::waiting(&String::from_utf8_lossy(&out.stdout))
}

fn refresh_tray(app: &AppHandle) {
    let state = read_waiting(app);
    if let Err(e) = &state {
        shell(app).log(&format!("tray: {e}"));
    }
    let handle = app.clone();
    let _ = app.run_on_main_thread(move || {
        let Some(tray) = handle.tray_by_id(TRAY) else { return };
        let count = state.as_ref().map(|w| w.count).unwrap_or(0);
        if let Ok(menu) = tray_menu(&handle, &state) {
            let _ = tray.set_menu(Some(menu));
        }
        // the number beside the icon (macOS, Linux); Windows has only the tooltip
        let _ = tray.set_title(Some(if count > 0 { count.to_string() } else { String::new() }));
        let _ = tray.set_tooltip(Some(if count > 0 { format!("Foreman: {count} waiting") } else { "Foreman".into() }));
    });
}

fn build_tray(app: &AppHandle) -> tauri::Result<()> {
    let mut tray = TrayIconBuilder::with_id(TRAY)
        .tooltip("Foreman")
        .menu(&tray_menu(app, &Ok(Waiting::default()))?)
        .show_menu_on_left_click(true)
        .on_menu_event(|app, event| match event.id().as_ref() {
            "open" => open_in_background(app, ""),
            "settings" => open_in_background(app, "settings/App"),
            id if id.starts_with("work-") => open_in_background(app, "inbox"),
            "update" => check_updates(app, true),
            "log" => open_path(app, &shell(app).log_file),
            "quit" => app.exit(0),
            _ => {}
        });
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.build(app)?;
    Ok(())
}

// ---------- the app's own settings, shown on Foreman's Settings screen ----------

/// Only the Foreman window: it shows the page that this app started, on this computer.
fn foreman_page(window: &WebviewWindow) -> Result<(), String> {
    let local = window.url().is_ok_and(|u| u.host_str() == Some("127.0.0.1"));
    (window.label() == "main" && local).then_some(()).ok_or_else(|| "not allowed".into())
}

#[tauri::command]
fn app_settings(window: WebviewWindow) -> Result<serde_json::Value, String> {
    foreman_page(&window)?;
    let app = window.app_handle();
    let s = shell(app).settings.lock().unwrap().clone();
    Ok(serde_json::json!({ "tray": s.tray, "keep_running": s.keep_running, "version": app.package_info().version.to_string() }))
}

#[tauri::command]
fn app_set(window: WebviewWindow, key: String, on: bool) -> Result<(), String> {
    foreman_page(&window)?;
    let app = window.app_handle();
    let state = shell(app);
    {
        let mut s = state.settings.lock().unwrap();
        match key.as_str() {
            "tray" => s.tray = on,
            "keep_running" => s.keep_running = on,
            _ => return Err("unknown setting".into()),
        }
    }
    state.save();
    if key == "tray" {
        let tray = app.tray_by_id(TRAY).ok_or("This computer has no tray.")?;
        tray.set_visible(on).map_err(|e| e.to_string())?;
        state.tray_on.store(on, Ordering::SeqCst);
    }
    Ok(())
}

#[tauri::command]
fn app_check_update(window: WebviewWindow) -> Result<(), String> {
    foreman_page(&window)?;
    check_updates(window.app_handle(), true);
    Ok(())
}

#[tauri::command]
fn app_show_log(window: WebviewWindow) -> Result<(), String> {
    foreman_page(&window)?;
    let app = window.app_handle();
    open_path(app, &shell(app).log_file);
    Ok(())
}

// ---------- updates ----------

/// `asked`: the person chose "Check for updates", so "none" and errors are shown too.
fn check_updates(app: &AppHandle, asked: bool) {
    let app = app.clone();
    *shell(&app).update.lock().unwrap() = None;
    tauri::async_runtime::spawn(async move {
        let found = updates::check(&app).await;
        let running = app.package_info().version.to_string();
        shell(&app).log(&match &found {
            Ok(Some(u)) => format!("update check: {} is available (running {running})", u.version),
            Ok(None) => format!("update check: up to date (running {running})"),
            Err(e) => format!("update check: {e}"),
        });
        let has_update = matches!(found, Ok(Some(_)));
        let answer = update_answer(found);
        // an earlier "none" or error must not hide the next check's answer
        *shell(&app).update.lock().unwrap() = (asked || has_update).then(|| answer.clone());
        if !asked && !has_update {
            return;
        }
        local_window(&app, "update", "Foreman: update", (560.0, 460.0));
        let _ = app.emit_to("update", "update", answer);
    });
}

#[derive(Debug, Clone, Serialize)]
struct UpdateAnswer {
    update: Option<updates::Info>,
    message: String,
}

fn update_answer(found: Result<Option<updates::Info>, String>) -> UpdateAnswer {
    match found {
        Ok(Some(u)) => UpdateAnswer { update: Some(u), message: String::new() },
        Ok(None) => UpdateAnswer { update: None, message: "The app is up to date.".into() },
        Err(e) => UpdateAnswer { update: None, message: e },
    }
}

// ---------- commands: the app's own pages only ----------

/// The Foreman and review windows show a web page; it must not reach the app.
fn own_page(window: &WebviewWindow) -> Result<(), String> {
    matches!(window.label(), "panel" | "update").then_some(()).ok_or_else(|| "not allowed".into())
}

#[tauri::command]
fn panel_state(window: WebviewWindow) -> Result<Panel, String> {
    own_page(&window)?;
    Ok(shell(window.app_handle()).panel.lock().unwrap().clone())
}

#[tauri::command]
async fn detect(window: WebviewWindow) -> Result<serde_json::Value, String> {
    own_page(&window)?;
    ask_installer(window.app_handle().clone(), &["--detect"]).await
}

/// Runs the installer for one answer: the last `@kit` line it prints.
async fn ask_installer(app: AppHandle, args: &[&str]) -> Result<serde_json::Value, String> {
    let c = shell(&app).installer(&args.iter().map(|a| a.to_string()).collect::<Vec<_>>());
    let found = std::sync::Arc::new(Mutex::new(None));
    let slot = found.clone();
    tauri::async_runtime::spawn_blocking(move || {
        kit::run_lines(c, move |l| match crate::logic::kit_event(l) {
            Some(e) => *slot.lock().unwrap() = Some(e),
            None => shell(&app).log(l),
        })
    })
    .await
    .map_err(|e| e.to_string())??;
    let found = found.lock().unwrap().take();
    found.ok_or_else(|| "The kit did not answer. See the log.".into())
}

/// What "Remove the old kit and install Foreman" would do (`clean-install.mjs` without `--apply`).
#[tauri::command]
async fn clean_list(window: WebviewWindow) -> Result<serde_json::Value, String> {
    own_page(&window)?;
    ask_installer(window.app_handle().clone(), &["--clean"]).await
}

/// The system's folder picker, run by the kit (`lib/folders.mjs`), so Foreman in a browser has it too.
#[tauri::command]
async fn pick_folders(window: WebviewWindow) -> Result<serde_json::Value, String> {
    own_page(&window)?;
    ask_installer(window.app_handle().clone(), &["--pick"]).await
}

/// Projects on every local drive; changes nothing.
#[tauri::command]
async fn scan_folders(window: WebviewWindow) -> Result<serde_json::Value, String> {
    own_page(&window)?;
    ask_installer(window.app_handle().clone(), &["--scan"]).await
}

#[tauri::command]
fn install(
    window: WebviewWindow,
    coding_roots: Vec<String>,
    ignored: Vec<String>,
    scanned: bool,
    tools: bool,
    clean: bool,
) -> Result<(), String> {
    own_page(&window)?;
    let app = window.app_handle().clone();
    if shell(&app).installing.swap(true, Ordering::SeqCst) {
        return Err("The installation is running.".into());
    }
    let mut args = Vec::new();
    for root in coding_roots.iter().map(|r| r.trim()).filter(|r| !r.is_empty()) {
        args.extend(["--coding-root".to_string(), root.to_string()]);
    }
    for folder in ignored {
        args.extend(["--ignore-folder".to_string(), folder]);
    }
    if scanned {
        args.push("--auto-scan".into());
    }
    if !tools {
        args.push("--no-tools".into());
    }
    if clean {
        args.extend(["--clean".to_string(), "--apply".into()]);
    }
    // the installer may replace the kit copy that Foreman runs from
    shell(&app).stop_foreman();
    let command = shell(&app).installer(&args);
    std::thread::spawn(move || {
        let on_line = app.clone();
        let ran = kit::run_lines(command, move |l| {
            shell(&on_line).log(l);
            if let Some(event) = crate::logic::kit_event(l) {
                if event["type"] == "done" && event["ok"] == true {
                    if let Some(dir) = event["kit"].as_str() {
                        shell(&on_line).settings.lock().unwrap().kit_path = Some(dir.into());
                        shell(&on_line).save();
                    }
                }
                let _ = on_line.emit_to("panel", "kit", event);
            }
        });
        shell(&app).installing.store(false, Ordering::SeqCst);
        if ran != Ok(true) {
            let detail = ran.err().unwrap_or_else(|| "The installer ended with an error. See the log.".into());
            let _ = app.emit_to("panel", "kit", serde_json::json!({ "type": "failed", "detail": detail }));
        }
    });
    Ok(())
}

#[tauri::command]
fn open(window: WebviewWindow) -> Result<(), String> {
    own_page(&window)?;
    open_in_background(window.app_handle(), "");
    Ok(())
}

#[tauri::command]
fn show_log(window: WebviewWindow) -> Result<(), String> {
    own_page(&window)?;
    let app = window.app_handle();
    open_path(app, &shell(app).log_file);
    Ok(())
}

#[tauri::command]
fn quit(window: WebviewWindow) -> Result<(), String> {
    own_page(&window)?;
    window.app_handle().exit(0);
    Ok(())
}

#[tauri::command]
fn update_state(window: WebviewWindow) -> Result<Option<UpdateAnswer>, String> {
    own_page(&window)?;
    Ok(shell(window.app_handle()).update.lock().unwrap().clone())
}

#[tauri::command]
async fn update_install(window: WebviewWindow) -> Result<(), String> {
    own_page(&window)?;
    let app = window.app_handle().clone();
    let stop = app.clone();
    updates::install(&app, move || shell(&stop).stop_foreman()).await
}

pub fn run() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            panel_state,
            detect,
            clean_list,
            pick_folders,
            scan_folders,
            install,
            open,
            show_log,
            quit,
            update_state,
            update_install,
            app_settings,
            app_set,
            app_check_update,
            app_show_log
        ])
        .setup(|app| {
            let config = app.path().app_config_dir()?;
            let logs = app.path().app_log_dir()?;
            std::fs::create_dir_all(&logs)?;
            let settings_file = config.join("app.json");
            app.manage(Shell {
                settings: Mutex::new(Settings::load(&settings_file)),
                settings_file,
                log_file: logs.join("app.log"),
                bundled: app.path().resource_dir()?.join("kit"),
                tonaldepth: app.path().resource_dir()?.join("tonaldepth"),
                foreman: Mutex::default(),
                panel: Mutex::default(),
                update: Mutex::default(),
                installing: AtomicBool::new(false),
                tray_on: AtomicBool::new(false),
            });
            let handle = app.handle().clone();
            // built even when switched off, so Settings can show it again
            // Linux without the appindicator library panics here instead of returning an error
            match std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| build_tray(&handle))) {
                Ok(Ok(())) => {
                    let wanted = shell(&handle).settings.lock().unwrap().tray;
                    if let Some(tray) = handle.tray_by_id(TRAY) {
                        let _ = tray.set_visible(wanted);
                    }
                    shell(&handle).tray_on.store(wanted, Ordering::SeqCst);
                    let tick = handle.clone();
                    std::thread::spawn(move || loop {
                        refresh_tray(&tick);
                        std::thread::sleep(Duration::from_secs(60));
                    });
                }
                other => shell(&handle).log(&format!("no tray icon: {:?}", other.map(|r| r.err()))),
            }
            let first = handle.clone();
            std::thread::spawn(move || boot(&first));
            let later = handle.clone();
            std::thread::spawn(move || {
                std::thread::sleep(Duration::from_secs(15));
                check_updates(&later, false);
            });
            Ok(())
        })
        .on_window_event(|window, event| {
            let app = window.app_handle();
            if window.label() != "main" {
                return;
            }
            if let WindowEvent::CloseRequested { api, .. } = event {
                if let (Ok(size), Ok(scale)) = (window.inner_size(), window.scale_factor()) {
                    let size = size.to_logical::<f64>(scale);
                    let state = shell(app);
                    let mut s = state.settings.lock().unwrap();
                    (s.width, s.height) = (size.width, size.height);
                }
                shell(app).save();
                // with a tray the app stays for its counts; Quit is in the tray menu
                if shell(app).tray_on.load(Ordering::SeqCst) && shell(app).settings.lock().unwrap().keep_running {
                    api.prevent_close();
                    let _ = window.hide();
                } else {
                    app.exit(0);
                }
            }
        })
        .build(tauri::generate_context!())
        .expect("the app could not start");
    app.run(|app, event| match event {
        // closing the panel or the update window must not end an app that lives in the tray
        RunEvent::ExitRequested { code: None, api, .. } if shell(app).tray_on.load(Ordering::SeqCst) => api.prevent_exit(),
        RunEvent::Exit => shell(app).stop_foreman(),
        #[cfg(target_os = "macos")]
        RunEvent::Reopen { .. } => open_in_background(app, ""),
        _ => {}
    });
}
