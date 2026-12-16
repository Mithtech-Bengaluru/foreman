fn main() {
    println!("cargo:rerun-if-env-changed=FOREMAN_UPDATE_URL");
    // every command is listed, so each window gets only what its capability names
    const COMMANDS: &[&str] = &[
        "panel_state",
        "detect",
        "clean_list",
        "pick_folders",
        "scan_folders",
        "install",
        "open",
        "show_log",
        "quit",
        "update_state",
        "update_install",
        "app_settings",
        "app_set",
        "app_check_update",
        "app_show_log",
    ];
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(tauri_build::AppManifest::new().commands(COMMANDS)))
        .expect("tauri build script");
}
