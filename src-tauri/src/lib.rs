// The app is a plain web app in ../app; Tauri wraps it in a native window.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running Journal Tracker");
}
