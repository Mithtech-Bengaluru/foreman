// Keeps Windows from opening a console window beside the app.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    mithtech_kit_app_lib::run()
}
