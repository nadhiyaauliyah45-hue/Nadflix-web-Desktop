// Satu-satunya tempat yang menyentuh penyimpanan token login.
//
// - Web: localStorage (key "nf-token", sama seperti sebelumnya).
// - Desktop: Windows Credential Manager (keyring OS) lewat perintah Tauri,
//   sehingga token tidak tersimpan sebagai teks biasa di profil WebView2.
//
// Token disimpan di memori selama aplikasi berjalan; initSession() memuatnya sekali saat start.

export interface TokenStorage {
  load(): Promise<string | null>;
  save(token: string): Promise<void>;
  clear(): Promise<void>;
}

const KEY = "nf-token";

export const localStorageBackend: TokenStorage = {
  async load() {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  },
  async save(token) {
    try {
      localStorage.setItem(KEY, token);
    } catch {
      // penyimpanan tidak tersedia: token hanya hidup di memori
    }
  },
  async clear() {
    try {
      localStorage.removeItem(KEY);
    } catch {
      // abaikan
    }
  },
};

type Invoke = (command: string, args?: Record<string, unknown>) => Promise<unknown>;

/**
 * Penyimpanan berbasis keyring OS lewat perintah Tauri token_get/token_set/token_clear.
 * Bila keyring tidak tersedia, jatuh ke `fallback` agar login tetap bisa dipakai.
 * Token lama di localStorage dipindahkan ke keyring lalu dihapus (migrasi sekali jalan).
 */
export function createKeyringStorage(
  invoke: Invoke,
  fallback: TokenStorage = localStorageBackend
): TokenStorage {
  return {
    async load() {
      try {
        const stored = (await invoke("token_get")) as string | null;
        if (stored) return stored;

        const legacy = await fallback.load();
        if (legacy) {
          await invoke("token_set", { token: legacy });
          await fallback.clear();
        }
        return legacy;
      } catch (err) {
        console.warn("Keyring tidak tersedia, memakai penyimpanan cadangan:", err);
        return fallback.load();
      }
    },
    async save(token) {
      try {
        await invoke("token_set", { token });
        await fallback.clear(); // pastikan tidak ada salinan plaintext
      } catch (err) {
        console.warn("Gagal menyimpan ke keyring, memakai penyimpanan cadangan:", err);
        await fallback.save(token);
      }
    },
    async clear() {
      // Hapus di kedua tempat agar logout benar-benar bersih
      await Promise.allSettled([invoke("token_clear"), fallback.clear()]);
    },
  };
}

let backend: TokenStorage = localStorageBackend;
let cached: string | null = null;

export const configureTokenStorage = (storage: TokenStorage): void => {
  backend = storage;
};

/** Panggil sekali sebelum render pertama. */
export async function initSession(): Promise<void> {
  try {
    cached = await backend.load();
  } catch {
    cached = null;
  }
}

export const getToken = (): string | null => cached;

export const setToken = (token: string): void => {
  cached = token;
  void backend.save(token).catch((err) => console.warn("Gagal menyimpan token:", err));
};

export const clearToken = (): void => {
  cached = null;
  void backend.clear().catch((err) => console.warn("Gagal menghapus token:", err));
};
