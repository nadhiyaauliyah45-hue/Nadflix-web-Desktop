const path = require("path");
const fs = require("fs");

const envPath = path.join(__dirname, "..", ".env");
const exists = fs.existsSync(envPath);
const result = require("dotenv").config({ path: envPath });

// Terima MONGODB_URI sebagai pengganti MONGO_URI
process.env.MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI || "";

const keysFound = Object.keys(result.parsed || {});

if (!exists) {
  console.warn(`[env] File .env TIDAK ditemukan di: ${envPath}`);
} else if (!keysFound.length) {
  console.warn(
    `[env] File .env ditemukan tetapi kosong/tidak terbaca (cek encoding UTF-8): ${envPath}`
  );
}

// Peringatan (bukan penghentian) bila secret tampak lemah
const warnWeakSecrets = () => {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
    console.warn("[env] JWT_SECRET kurang dari 32 karakter. Gunakan nilai acak yang panjang.");
  }
};

module.exports = { envPath, exists, keysFound, warnWeakSecrets };
