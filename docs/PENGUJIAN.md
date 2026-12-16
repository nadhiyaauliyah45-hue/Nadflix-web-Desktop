# Pengujian

Dokumen ini memisahkan dengan tegas **yang benar-benar dijalankan** dari **yang belum**.

## A. Dijalankan (otomatis, dapat diulang dengan `npm run test`)

| Paket | Alat | Jumlah | Cakupan |
|---|---|---|---|
| `@nadflix/api` | `node:test` | 25 | Health, CORS (origin Tauri/dev/asing, preflight), Helmet, maintenance 503; validasi registrasi; bcrypt; JWT (HS256, kedaluwarsa, tanda tangan salah, alg none/HS512, user terhapus, tanpa Bearer); **celah ADMIN_EMAIL** (admin pertama, setelah admin ada, `ADMIN_BOOTSTRAP=false`, mass-assignment role); proteksi CRUD film 401/403/200/201/404; validasi film; mass-assignment film; kontrak daftar film; injeksi operator query; `year`/`minRating` tidak valid; rate limit login (429) |
| `@nadflix/shared` | Vitest + jsdom | 17 | Normalisasi `VITE_API_URL`; klasifikasi error; interceptor (Bearer, event koneksi, 401); sesi localStorage; **keyring** (simpan, muat, migrasi token lama, logout bersih, fallback bila keyring gagal); `openExternal` (hanya http/https, native vs fallback) |
| `@nadflix/ui` | Vitest + jsdom + Testing Library | 12 | Banner koneksi (maintenance, offline, coba lagi, pulih); App end-to-end dengan API tiruan (login, logout, role admin di navbar, maintenance saat start tanpa menghapus token, 401 → login); versi/pembaruan desktop |
| `@nadflix/desktop` | `node:test` | 5 | Penyusunan CSP; penolakan URL kosong/placeholder/non-HTTPS; aktivasi updater hanya bila kunci lengkap; kunci privat tidak bocor ke konfigurasi; `latest.json` |
| `nadflix-desktop` (Rust) | `cargo test` | 1 | Roundtrip keyring (simpan, baca, timpa, hapus) |

Total **60 tes lulus**. Tambahan:

- `rush install` dari nol (hapus semua `node_modules` dan `common/temp`) → `rush build` (7 proyek) → `rush test`: sukses.
- Pemeriksaan tipe TypeScript (`tsc`) pada `types` dan `shared`: sukses.
- `cargo check` dan `cargo build` proyek Tauri: sukses.
- **Binari Tauri dijalankan** (Linux, WebKitGTK, layar virtual) dengan konfigurasi updater/keyring/izin: tidak crash; antarmuka login NADFLIX tampil lengkap (font lokal, logo, tema) dan banner koneksi muncul karena server memang tidak terjangkau. Bukti: [img/desktop-login-linux-check.png](img/desktop-login-linux-check.png).
- Jalur Render dipraktikkan: `services/api` disalin sendirian, `npm install --omit=dev`, `/api/health` 200.
- Jalur Vercel: `@vercel/nft` melacak `api/index.js` dan menemukan semua dependensi runtime backend.
- Server dev web (Vite) merespons 200 untuk halaman, modul workspace, aset, dan CSS Tailwind.

## B. TIDAK dijalankan (butuh lingkungan yang tidak tersedia di sini)

| Item | Alasan | Cara menguji |
|---|---|---|
| Aplikasi di **Windows 10/11 / WebView2** | Lingkungan Linux. Uji Linux memakai WebKitGTK, bukan WebView2 | Checklist [PANDUAN-DESKTOP.md §9](../PANDUAN-DESKTOP.md#9-checklist-uji-manual-wajib-sebelum-dibagikan) |
| Build **installer EXE/MSI** | Butuh Windows (NSIS/WiX) | `npm run build:desktop` atau workflow `release-desktop.yml` |
| Windows Credential Manager | Kode yang sama teruji di keyutils Linux; backend Windows belum | Lihat entri di Credential Manager setelah login |
| **Koneksi MongoDB Atlas nyata** | Tidak ada kredensial/akses jaringan; tes memakai model palsu di memori | Jalankan API dengan `.env` asli, lalu `GET /api/movies` |
| Integrasi **TMDB** nyata / `seed:200` | Tidak ada API key/akses jaringan | `npm run seed:200` di PC-mu |
| Deploy nyata **Render/Vercel** | Tidak ada akun | Ikuti [DEPLOYMENT.md](DEPLOYMENT.md) |
| **GitHub Actions** | Tidak dijalankan di GitHub (YAML tervalidasi sintaksnya saja) | Push dan lihat tab Actions |
| **Pembaruan otomatis end-to-end** | Butuh kunci penandatangan + rilis nyata | DEPLOYMENT.md §6; uji dengan memasang v1.0.0 lalu merilis v1.0.1 |
| Tautan eksternal membuka **satu** tab di browser default | Butuh desktop Windows | Klik Trailer/Tonton/Situs resmi |
| **Multi-PC** | Butuh dua komputer dan server online | Langkah di bawah |

## C. Langkah uji multi-PC (manual)

Prasyarat: backend online (HTTPS), `VITE_API_URL` terisi, installer dibuat dari kode ini.

1. Pasang installer di **PC-1** dan **PC-2**.
2. PC-1: daftar akun A. PC-2: daftar akun B. Keduanya harus bisa login (akun tersimpan di server yang sama).
3. Login admin (akun yang dibuat lewat `ADMIN_EMAIL`/`make-admin`) di PC-1, tambah film "Uji Multi-PC".
4. PC-2: muat ulang katalog → film itu muncul. Buka juga **website** → film yang sama muncul.
5. PC-2 (akun biasa): menu Admin tidak ada; panggilan tulis ke API ditolak 403 (lihat tes otomatis).
6. Hapus film uji di PC-1 → hilang di PC-2 dan website.
7. Pastikan tidak ada database lokal: aplikasi tidak menulis berkas `.db`/`.json` data film; satu-satunya berkas pengguna adalah profil WebView2 (preferensi bahasa/tema) dan entri Credential Manager (token).
