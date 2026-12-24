mod models;
mod scanner;

use models::ScanResult;
use scanner::scan_directories;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

#[tauri::command]
async fn scan_music_folders(app: AppHandle, folders: Vec<String>) -> Result<ScanResult, String> {
    let cache_dir = app
        .path()
        .app_cache_dir()
        .unwrap_or_else(|_| PathBuf::from("/tmp/auramusic_cache"))
        .join("covers");

    tauri::async_runtime::spawn_blocking(move || scan_directories(folders, cache_dir))
        .await
        .map_err(|e| format!("Task join error: {}", e))
}

#[tauri::command]
fn check_files_exist(paths: Vec<String>) -> Vec<String> {
    paths
        .into_iter()
        .filter(|p| std::path::Path::new(p).exists())
        .collect()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            scan_music_folders,
            check_files_exist
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
