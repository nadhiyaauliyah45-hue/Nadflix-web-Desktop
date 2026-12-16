// NADFLIX Desktop hanya berperan sebagai client.
// Semua data (user, film) diambil dari API server pusat lewat HTTPS.
//
// - opener : link eksternal (YouTube, platform streaming) dibuka di browser default
// - updater/process : pembaruan aplikasi desktop (aktif bila build ditandatangani)
// - token : token login disimpan di keyring OS, bukan di localStorage
mod token;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            token::token_get,
            token::token_set,
            token::token_clear
        ])
        .run(tauri::generate_context!())
        .expect("gagal menjalankan NADFLIX Desktop");
}
