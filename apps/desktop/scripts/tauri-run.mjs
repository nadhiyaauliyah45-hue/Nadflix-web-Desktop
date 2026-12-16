// Menjalankan `tauri dev` / `tauri build` dengan CSP yang otomatis memuat alamat API dari
// VITE_API_URL, sehingga alamat server hanya diisi di SATU tempat.
//
// Pemakaian:  node scripts/tauri-run.mjs dev
//             node scripts/tauri-run.mjs build [opsi tauri lainnya]
//             node scripts/tauri-run.mjs build --print-config   (hanya tampilkan konfigurasi)
import { spawn } from "node:child_process";
import { loadEnv } from "vite";
import { resolveBuildConfig } from "./lib.mjs";

const args = process.argv.slice(2);
const printOnly = args.includes("--print-config");
const [mode, ...rest] = args.filter((a) => a !== "--print-config");

if (!["dev", "build"].includes(mode)) {
  console.error("Gunakan: node scripts/tauri-run.mjs <dev|build>");
  process.exit(1);
}

const fileEnv = loadEnv(mode === "build" ? "production" : "development", process.cwd(), "VITE_");
// Variabel dari shell/CI (mis. GitHub Actions) lebih diutamakan daripada file .env
const apiUrl = (process.env.VITE_API_URL || fileEnv.VITE_API_URL || "").trim();

let result;
try {
  result = resolveBuildConfig({ mode, apiUrl, env: process.env });
} catch (err) {
  console.error(`\n[NADFLIX] ${err.message}\n`);
  process.exit(1);
}

console.log(`[NADFLIX] tauri ${mode} | API: ${result.apiOrigin || "(proxy dev /api)"}`);
result.notes.forEach((note) => console.log(`[NADFLIX] ${note}`));

if (printOnly) {
  // Kunci privat tidak pernah dicetak: tauriConfig hanya memuat kunci PUBLIK
  console.log(JSON.stringify(result.tauriConfig, null, 2));
  process.exit(0);
}

const child = spawn("npx", ["tauri", mode, ...rest], {
  stdio: "inherit",
  shell: true,
  env: {
    ...process.env,
    ...(apiUrl ? { VITE_API_URL: apiUrl } : {}),
    VITE_UPDATER_ENABLED: result.updaterEnabled ? "true" : "false",
    TAURI_CONFIG: JSON.stringify(result.tauriConfig),
  },
});

child.on("exit", (code) => process.exit(code ?? 1));
