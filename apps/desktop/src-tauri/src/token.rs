// Penyimpanan token login di keyring sistem operasi (Windows Credential Manager).
// Frontend hanya memanggil token_get / token_set / token_clear; token tidak pernah
// ditulis sebagai teks biasa ke folder profil WebView2.
use keyring::Entry;

const SERVICE: &str = "com.nadflix.desktop";
const ACCOUNT: &str = "session-token";

fn entry(account: &str) -> Result<Entry, String> {
    Entry::new(SERVICE, account).map_err(|e| e.to_string())
}

pub fn get_for(account: &str) -> Result<Option<String>, String> {
    match entry(account)?.get_password() {
        Ok(value) => Ok(Some(value)),
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(e) => Err(e.to_string()),
    }
}

pub fn set_for(account: &str, token: &str) -> Result<(), String> {
    entry(account)?.set_password(token).map_err(|e| e.to_string())
}

pub fn clear_for(account: &str) -> Result<(), String> {
    match entry(account)?.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(e) => Err(e.to_string()),
    }
}

#[tauri::command]
pub fn token_get() -> Result<Option<String>, String> {
    get_for(ACCOUNT)
}

#[tauri::command]
pub fn token_set(token: String) -> Result<(), String> {
    set_for(ACCOUNT, &token)
}

#[tauri::command]
pub fn token_clear() -> Result<(), String> {
    clear_for(ACCOUNT)
}

#[cfg(test)]
mod tests {
    use super::*;

    // Memakai nama akun khusus tes agar token login asli tidak pernah tersentuh.
    const TEST_ACCOUNT: &str = "test-roundtrip";

    #[test]
    fn simpan_baca_hapus_token() {
        let _ = clear_for(TEST_ACCOUNT);
        assert_eq!(get_for(TEST_ACCOUNT), Ok(None), "awalnya kosong");

        set_for(TEST_ACCOUNT, "token-uji").expect("simpan");
        assert_eq!(get_for(TEST_ACCOUNT), Ok(Some("token-uji".to_string())));

        set_for(TEST_ACCOUNT, "token-baru").expect("timpa");
        assert_eq!(get_for(TEST_ACCOUNT), Ok(Some("token-baru".to_string())));

        clear_for(TEST_ACCOUNT).expect("hapus");
        assert_eq!(get_for(TEST_ACCOUNT), Ok(None));
        clear_for(TEST_ACCOUNT).expect("hapus lagi tidak error");
    }
}
