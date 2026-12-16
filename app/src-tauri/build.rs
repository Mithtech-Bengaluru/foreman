fn main() {
    println!("cargo:rerun-if-env-changed=FOREMAN_UPDATE_URL");
    tauri_build::build()
}
