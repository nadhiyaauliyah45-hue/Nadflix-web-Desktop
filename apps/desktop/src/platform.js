// Kemampuan native NADFLIX Desktop yang disuntikkan ke @nadflix/ui lewat registerPlatform().
import { getVersion } from "@tauri-apps/api/app";
import { openUrl } from "@tauri-apps/plugin-opener";

// Pembaruan otomatis hanya aktif bila build dikonfigurasi dengan kunci penandatangan
// (lihat scripts/tauri-run.mjs, yang mengisi VITE_UPDATER_ENABLED).
const createUpdater = () => {
  let pending = null;

  return {
    async check() {
      const { check } = await import("@tauri-apps/plugin-updater");
      pending = await check();
      return pending ? { version: pending.version, notes: pending.body } : null;
    },

    async install(onProgress) {
      if (!pending) throw new Error("Belum ada pembaruan yang ditemukan");

      let total = 0;
      let received = 0;

      await pending.downloadAndInstall((event) => {
        if (event.event === "Started") {
          total = event.data.contentLength ?? 0;
          onProgress?.(total ? 0 : null);
        } else if (event.event === "Progress") {
          received += event.data.chunkLength;
          onProgress?.(total ? Math.min(100, Math.round((received / total) * 100)) : null);
        } else if (event.event === "Finished") {
          onProgress?.(100);
        }
      });

      const { relaunch } = await import("@tauri-apps/plugin-process");
      await relaunch();
    },
  };
};

export async function createDesktopPlatform() {
  const platform = {
    kind: "desktop",
    appVersion: await getVersion().catch(() => "dev"),
    openExternal: (url) => openUrl(url),
  };

  if (import.meta.env.VITE_UPDATER_ENABLED === "true") {
    platform.updater = createUpdater();
  }

  return platform;
}
