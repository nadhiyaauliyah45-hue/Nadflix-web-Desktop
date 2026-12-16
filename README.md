# NADFLIX

Katalog film dengan informasi "tonton di mana", tersedia sebagai **website** dan **aplikasi desktop Windows**.
Semua platform memakai **satu backend API** dan **satu database MongoDB Atlas**.

```
NADFLIX Desktop (Tauri 2) ─┐
                           ├── HTTPS ── API Express (services/api) ── MongoDB Atlas
NADFLIX Website (Vite)    ─┘
```

Dikelola sebagai monorepo **Rush.js** (pnpm). Penjelasan lengkap: [docs/ARSITEKTUR.md](docs/ARSITEKTUR.md).

## Struktur

```
nadflix/
├── apps/
│   ├── web/                 Website (cangkang tipis: index.html + main.js)
│   └── desktop/             Desktop: cangkang + src-tauri/ (Rust), skrip build/rilis
├── services/
│   └── api/                 Backend Express + Mongoose (satu-satunya backend)
├── packages/
│   ├── ui/                  Halaman, komponen, i18n, tema (dipakai web & desktop)
│   ├── shared/              Klien API, sesi/token, abstraksi platform (TypeScript)
│   ├── types/               Tipe kontrak API (TypeScript)
│   └── config/              Factory Vite, preset Tailwind, tsconfig dasar
├── api/                     Fungsi serverless Vercel (opsional) yang membungkus services/api
├── common/                  Konfigurasi Rush (lockfile pnpm, skrip install-run-rush)
├── docs/                    Arsitektur, deployment, audit, pengujian
├── rush.json
├── render.yaml  vercel.json
└── PANDUAN-DESKTOP.md       Panduan untuk pengguna Windows (VS Code + PowerShell)
```

## Mulai cepat (PowerShell)

Prasyarat: Node.js 20+, Rust stable terbaru (untuk desktop), Microsoft C++ Build Tools. Detail: [PANDUAN-DESKTOP.md](PANDUAN-DESKTOP.md).

```powershell
npm run install:all        # instal semua dependensi lewat Rush
npm run build              # build semua paket
npm run test               # semua pengujian otomatis

# development (3 terminal)
copy services\api\.env.example services\api\.env     # lalu isi nilainya
npm run dev:api            # API  -> http://localhost:5000
npm run dev:web            # Web  -> http://localhost:5173
npm run dev:desktop        # Desktop (Tauri)

# installer Windows (setelah apps/desktop/.env.production diisi alamat server)
npm run build:desktop
```

Skrip root memanggil `node common/scripts/install-run-rush.js ...`, jadi Rush global tidak wajib.
Jika memakai Rush global: `rush install`, `rush build`, `rush test`, `rush update` (setelah mengubah dependensi).

## Dokumentasi

| Dokumen | Isi |
|---|---|
| [PANDUAN-DESKTOP.md](PANDUAN-DESKTOP.md) | Instal tool, jalankan di VS Code, build installer, instal di PC lain, update aplikasi, troubleshooting |
| [docs/ARSITEKTUR.md](docs/ARSITEKTUR.md) | Arsitektur, Rush, keamanan, penyimpanan token |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Environment variables, deploy backend (Render/Vercel/VPS), GitHub Actions, rilis & updater |
| [docs/AUDIT.md](docs/AUDIT.md) | Temuan audit dan daftar perubahan |
| [docs/PENGUJIAN.md](docs/PENGUJIAN.md) | Hasil pengujian yang benar-benar dijalankan, yang belum, dan langkah uji manual multi-PC |
