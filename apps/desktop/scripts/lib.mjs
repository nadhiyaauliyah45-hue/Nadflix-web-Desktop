// Logika murni untuk menyusun konfigurasi build Tauri (mudah diuji).

const PLACEHOLDER = /GANTI|API-DOMAIN|alamat-server-kamu|example\./i;

/**
 * @param {object} input
 * @param {"dev"|"build"} input.mode
 * @param {string} input.apiUrl  Nilai VITE_API_URL (sudah digabung dari shell/.env)
 * @param {Record<string,string|undefined>} input.env  Variabel lingkungan (CI/shell)
 */
export function resolveBuildConfig({ mode, apiUrl, env }) {
  const isBuild = mode === "build";
  let apiOrigin = "";

  if (apiUrl) {
    try {
      apiOrigin = new URL(apiUrl).origin;
    } catch {
      throw new Error(`VITE_API_URL tidak valid: "${apiUrl}"`);
    }
  }

  if (isBuild) {
    if (!apiUrl) {
      throw new Error(
        "VITE_API_URL belum diisi. Buat apps/desktop/.env.production berisi alamat server pusat,\n" +
          "contoh: VITE_API_URL=https://alamat-server-kamu.com"
      );
    }
    if (!apiOrigin.startsWith("https://")) {
      throw new Error(`Build production wajib memakai HTTPS. Nilai sekarang: ${apiUrl}`);
    }
    if (PLACEHOLDER.test(apiOrigin)) {
      throw new Error(
        `VITE_API_URL masih berisi placeholder (${apiUrl}). Ganti dengan alamat server asli.`
      );
    }
  }

  // ---- CSP: koneksi hanya ke server pusat (dan backend lokal saat development) ----
  const connect = ["'self'", "ipc:", "http://ipc.localhost"];
  if (apiOrigin) connect.push(apiOrigin);
  if (!isBuild) connect.push("http://localhost:5000", "http://127.0.0.1:5000");

  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    "img-src 'self' data: blob: https:",
    `connect-src ${[...new Set(connect)].join(" ")}`,
  ].join("; ");

  const tauriConfig = { app: { security: { csp } } };

  // ---- Pembaruan otomatis: aktif hanya bila kunci penandatangan lengkap ----
  const signingKey = (env.TAURI_SIGNING_PRIVATE_KEY || "").trim();
  const pubkey = (env.TAURI_UPDATER_PUBKEY || "").trim();
  const endpoint = (
    env.TAURI_UPDATER_ENDPOINT ||
    (env.GITHUB_REPOSITORY
      ? `https://github.com/${env.GITHUB_REPOSITORY}/releases/latest/download/latest.json`
      : "")
  ).trim();

  let updaterEnabled = false;
  const notes = [];

  if (isBuild && (signingKey || pubkey)) {
    if (!signingKey || !pubkey || !endpoint) {
      throw new Error(
        "Pembaruan otomatis butuh TAURI_SIGNING_PRIVATE_KEY, TAURI_UPDATER_PUBKEY, dan " +
          "TAURI_UPDATER_ENDPOINT (atau GITHUB_REPOSITORY). Lengkapi semuanya atau kosongkan semuanya."
      );
    }
    if (!endpoint.startsWith("https://")) {
      throw new Error(`Endpoint pembaruan wajib HTTPS: ${endpoint}`);
    }

    updaterEnabled = true;
    tauriConfig.bundle = { createUpdaterArtifacts: true };
    tauriConfig.plugins = { updater: { pubkey, endpoints: [endpoint] } };
  } else if (isBuild) {
    notes.push("Pembaruan otomatis NONAKTIF (kunci penandatangan tidak diisi).");
  }

  return { isBuild, apiOrigin, csp, tauriConfig, updaterEnabled, notes };
}
