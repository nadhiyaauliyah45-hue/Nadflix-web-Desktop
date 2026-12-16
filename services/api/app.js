const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const app = express();
app.set("trust proxy", 1);

app.use(helmet({ crossOriginResourcePolicy: false }));

const normalize = (u) => (u || "").trim().replace(/\/+$/, "");
const allowedOrigins = [
  // Development (Vite / tauri dev)
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  // NADFLIX Desktop (Tauri 2) pada build release.
  // Windows: http://tauri.localhost (https://tauri.localhost bila useHttpsScheme aktif).
  "http://tauri.localhost",
  "https://tauri.localhost",
  "tauri://localhost",
  // Situs web (opsional)
  normalize(process.env.CLIENT_URL),
].filter(Boolean);

app.use(
  cors((req, callback) => {
    const origin = req.headers.origin;
    const sameOrigin = origin && req.headers.host && origin.replace(/^https?:\/\//, "") === req.headers.host;
    const ok = !origin || sameOrigin || allowedOrigins.includes(normalize(origin));

    if (!ok) console.warn("CORS ditolak untuk origin:", origin);
    callback(null, { origin: ok, credentials: true });
  })
);

app.use(express.json({ limit: "1mb" }));

// Mode maintenance: set MAINTENANCE_MODE=true di environment server.
// Client desktop menampilkan pesan maintenance dan tombol "Coba Lagi".
app.use("/api", (_req, res, next) => {
  if (process.env.MAINTENANCE_MODE !== "true") return next();

  res.status(503).json({
    maintenance: true,
    message: "NADFLIX sedang dalam pemeliharaan. Silakan coba lagi nanti.",
  });
});

app.use("/api", rateLimit({ windowMs: 60000, limit: 300 }));

// Pembatasan lebih ketat untuk login/register (anti tebak password)
app.use(
  ["/api/auth/login", "/api/auth/register"],
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: Number(process.env.AUTH_RATE_LIMIT) || 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Terlalu banyak percobaan. Coba lagi dalam 15 menit." },
  })
);

app.use("/api/auth", require("./routes/auth"));
app.use("/api/movies", require("./routes/movies"));

app.get("/api/health", (_req, res) => {
  // apiVersion naik hanya bila kontrak API berubah tidak kompatibel (client lama berhenti bekerja)
  res.json({ status: "OK", ok: true, apiVersion: 1, message: "NADFLIX API berhasil terhubung" });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: "Terjadi kesalahan server" });
});

module.exports = app;
