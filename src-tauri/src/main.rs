#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{Manager, PhysicalSize};

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            if let Some(window) = app.get_webview_window("main") {
                if let Ok(Some(monitor)) = window.current_monitor() {
                    let screen = monitor.size();
                    let scale = monitor.scale_factor();
                    let width = (f64::from(screen.width) * 0.88).min(1280.0 * scale);
                    let height = (f64::from(screen.height) * 0.86).min(840.0 * scale);
                    let _ = window.set_size(PhysicalSize::new(width as u32, height as u32));
                    let _ = window.center();
                }
                let _ = window.show();
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Rooznegar");
}
