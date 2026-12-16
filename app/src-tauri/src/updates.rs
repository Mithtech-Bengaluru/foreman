//! Signed updates: `tauri-plugin-updater`. The address is baked in at build time, the public key is in
//! `tauri.conf.json`; the private key never comes near the repo (`app/README.md`).

use serde::Serialize;
use tauri::{AppHandle, Emitter};
use tauri_plugin_updater::UpdaterExt;

const DEFAULT_URL: &str = "https://github.com/suparikoli/mithtech-claude-kit/releases/latest/download/latest.json";
const PLACEHOLDER_KEY: &str = "MITHTECH_UPDATER_PUBLIC_KEY_PLACEHOLDER";

#[derive(Debug, Clone, Serialize)]
pub struct Info {
    pub version: String,
    pub notes: String,
}

/// The update address, when this build can verify an update.
fn configured(app: &AppHandle) -> Result<tauri::Url, String> {
    let key = app.config().plugins.0.get("updater").and_then(|u| u.get("pubkey")).and_then(|k| k.as_str()).unwrap_or("");
    if key.is_empty() || key == PLACEHOLDER_KEY {
        return Err("Updates are not set up in this build.".into());
    }
    let url = option_env!("MITHTECH_UPDATE_URL").filter(|u| !u.is_empty()).unwrap_or(DEFAULT_URL);
    tauri::Url::parse(url).map_err(|e| format!("Bad update address: {e}"))
}

async fn find(app: &AppHandle) -> Result<Option<tauri_plugin_updater::Update>, String> {
    let url = configured(app)?;
    app.updater_builder()
        .endpoints(vec![url])
        .and_then(|b| b.build())
        .map_err(|e| e.to_string())?
        .check()
        .await
        .map_err(|e| format!("Could not check for updates: {e}"))
}

pub async fn check(app: &AppHandle) -> Result<Option<Info>, String> {
    Ok(find(app).await?.map(|u| Info { version: u.version.clone(), notes: u.body.clone().unwrap_or_default() }))
}

/// Downloads and verifies; only a correct signature replaces the app. `before_replace` stops Foreman.
pub async fn install(app: &AppHandle, before_replace: impl FnOnce()) -> Result<(), String> {
    let update = find(app).await?.ok_or("The app is up to date.")?;
    let (app2, mut got) = (app.clone(), 0u64);
    let bytes = update
        .download(
            move |chunk, total| {
                got += chunk as u64;
                let _ = app2.emit_to("update", "progress", total.map(|t| got * 100 / t.max(1)));
            },
            || {},
        )
        .await
        .map_err(|e| format!("The update did not download or its signature is wrong: {e}"))?;
    before_replace();
    update.install(bytes).map_err(|e| format!("The update did not install: {e}"))?;
    app.restart();
}
