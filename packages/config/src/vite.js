// Factory konfigurasi Vite untuk apps/web dan apps/desktop.
// Keduanya memuat UI yang sama dari @nadflix/ui, sehingga konfigurasi dipusatkan di sini.
import path from "node:path";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "tailwindcss";
import autoprefixer from "autoprefixer";
import preset from "./tailwind-preset.js";

/**
 * @param {object} options
 * @param {string} options.appDir      Folder aplikasi (isi __dirname dari vite.config.js)
 * @param {boolean} [options.desktop]  true untuk build Tauri (port tetap, guard VITE_API_URL)
 */
export function createViteConfig({ appDir, desktop = false }) {
  const uiDir = path.resolve(appDir, "../../packages/ui");

  return defineConfig(({ mode }) => {
    const env = { ...loadEnv(mode, appDir, "VITE_"), ...process.env };

    // Pengaman: build desktop production tanpa alamat server menghasilkan aplikasi
    // yang tidak bisa terhubung. Hentikan lebih awal dengan pesan jelas.
    if (desktop && mode === "production" && env.TAURI_ENV_PLATFORM && !env.VITE_API_URL) {
      throw new Error(
        "VITE_API_URL belum diisi. Isi apps/desktop/.env.production dengan alamat server pusat " +
          "(contoh: VITE_API_URL=https://alamat-server-kamu.com) lalu build ulang."
      );
    }

    return {
      root: appDir,
      plugins: [react()],
      // Logo, favicon, dan ikon dipakai bersama oleh web dan desktop
      publicDir: path.join(uiDir, "public"),
      clearScreen: false,
      css: {
        postcss: {
          plugins: [
            tailwindcss({
              presets: [preset],
              content: [
                path.join(appDir, "index.html"),
                path.join(uiDir, "src/**/*.{js,jsx}"),
              ],
            }),
            autoprefixer(),
          ],
        },
      },
      server: {
        port: 5173,
        strictPort: true, // Tauri memakai devUrl http://localhost:5173
        proxy: { "/api": "http://localhost:5000" },
      },
      build: {
        outDir: path.join(appDir, "dist"),
        emptyOutDir: true,
        target: "es2021", // WebView2 (Chromium) di Windows 10/11 modern
      },
    };
  });
}
