// Abstraksi platform. Aplikasi desktop (Tauri) mendaftarkan kemampuan native-nya
// lewat registerPlatform(); web tidak mendaftarkan apa pun dan memakai perilaku browser.
// Dengan begitu kode Tauri tidak ikut ter-bundle ke website.

export interface UpdateInfo {
  version: string;
  notes?: string;
}

export interface UpdaterApi {
  /** Mengembalikan info versi baru, atau null bila sudah terbaru. */
  check(): Promise<UpdateInfo | null>;
  /** Mengunduh, memasang, lalu memulai ulang aplikasi. */
  install(onProgress?: (percent: number | null) => void): Promise<void>;
}

export interface DesktopPlatform {
  kind: "desktop";
  appVersion: string;
  openExternal(url: string): Promise<void>;
  /** Ada hanya bila pembaruan otomatis dikonfigurasi pada build ini. */
  updater?: UpdaterApi;
}

let current: DesktopPlatform | null = null;

export const registerPlatform = (platform: DesktopPlatform | null): void => {
  current = platform;
};

export const getPlatform = (): DesktopPlatform | null => current;

export const isDesktop = (): boolean => current?.kind === "desktop";

// Membuka link http(s) di browser default. Skema lain (javascript:, file:, dst.) ditolak.
export async function openExternal(url: string): Promise<void> {
  if (!/^https?:\/\//i.test(url || "")) return;

  if (current) {
    try {
      await current.openExternal(url);
      return;
    } catch (err) {
      console.error("Gagal membuka link eksternal:", err);
    }
  }

  window.open(url, "_blank", "noopener,noreferrer");
}
