// Menyamakan versi aplikasi desktop di package.json, tauri.conf.json, dan Cargo.toml.
// Pemakaian: npm run version:set -- 1.1.0
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const version = process.argv[2];

if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(version || "")) {
  console.error("Gunakan versi semver, contoh: npm run version:set -- 1.1.0");
  process.exit(1);
}

const editJson = (file) => {
  const full = path.join(root, file);
  const data = JSON.parse(fs.readFileSync(full, "utf8"));
  data.version = version;
  fs.writeFileSync(full, JSON.stringify(data, null, 2) + "\n");
};

editJson("package.json");
editJson("src-tauri/tauri.conf.json");

const cargo = path.join(root, "src-tauri/Cargo.toml");
const text = fs.readFileSync(cargo, "utf8");
const updated = text.replace(/(\[package\][\s\S]*?\nversion\s*=\s*)"[^"]+"/, `$1"${version}"`);
if (updated === text && !text.includes(`version = "${version}"`)) {
  console.error("Gagal memperbarui versi di Cargo.toml");
  process.exit(1);
}
fs.writeFileSync(cargo, updated);

console.log(`Versi desktop diatur ke ${version}. Jalankan "cargo update -p nadflix-desktop" bila perlu memperbarui Cargo.lock.`);
