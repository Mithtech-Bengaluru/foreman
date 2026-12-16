fn main() {
    println!("cargo:rerun-if-env-changed=MITHTECH_UPDATE_URL");
    tauri_build::build()
}
