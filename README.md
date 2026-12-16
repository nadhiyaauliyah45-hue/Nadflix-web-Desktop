# NADFLIX

# Arsitektur NADFLIX

## Gambaran

```
NADFLIX Desktop ─┐
NADFLIX Website ─┼── HTTPS API ── Express (services/api) ── MongoDB Atlas
                 ┘
```

- **Desktop** dan **Website** hanyalah *client*. Tidak ada backend, `.env`, atau database di installer desktop.
- Satu backend, satu database: semua pengguna melihat data yang sama. Tidak ada database lokal per PC.
- Alamat server dikonfigurasi lewat `VITE_API_URL` (build-time, publik). Rahasia (`MONGO_URI`, `JWT_SECRET`, `TMDB_API_KEY`) hanya ada di environment server.

## Monorepo Rush

| Paket | Folder | Peran |
|---|---|---|
| `@nadflix/types` | `packages/types` | Tipe TypeScript kontrak API (`Movie`, `User`, `AuthResponse`, ...) |
| `@nadflix/config` | `packages/config` | Factory Vite (`createViteConfig`), preset Tailwind, `tsconfig.base.json` |
| `@nadflix/shared` | `packages/shared` | Klien API (axios + interceptor), sesi/token, abstraksi platform |
| `@nadflix/ui` | `packages/ui` | Seluruh UI React (halaman, komponen, i18n, CSS, logo/ikon) |
| `@nadflix/web` | `apps/web` | Cangkang website: `index.html` + `main.js` |
| `@nadflix/desktop` | `apps/desktop` | Cangkang desktop + `src-tauri/` + skrip rilis |
| `@nadflix/api` | `services/api` | Backend Express |

Urutan dependensi: `types → shared → ui → (web, desktop)`; `config → (shared, ui, web, desktop)`; `api` berdiri sendiri.

Prinsip:

- **UI satu sumber.** Web dan desktop memuat kode yang sama dari `@nadflix/ui`; perbedaan perilaku disuntikkan lewat `registerPlatform()` (desktop) dan `configureTokenStorage()`. Kode Tauri tidak ikut ter-bundle ke website.
- **Backend mandiri.** `services/api` tidak bergantung pada paket workspace, sehingga bisa di-deploy dengan `npm install` biasa (Render) tanpa Rush.
- **Konfigurasi tidak bertabrakan.** Vite/Tailwind dipusatkan di `@nadflix/config`; tiap app hanya punya `vite.config.js` 5 baris. `publicDir` menunjuk ke `packages/ui/public` (logo/ikon satu salinan).
- **Dependensi tidak ganda.** Versi disatukan lewat `common-versions.json` dan `ensureConsistentVersions`. `react`/`react-dom` dideklarasikan juga di app karena `@vitejs/plugin-react` me-resolve-nya dari folder app (satu salinan di store pnpm).
- Rush memakai pnpm 9.15.9 (`rush.json`), lockfile di `common/config/rush/pnpm-lock.yaml` (wajib di-commit).

Perintah Rush yang dipakai: `install` (lockfile beku, untuk CI/PC baru), `update` (setelah mengubah `package.json`), `build`, `test` (perintah kustom di `command-line.json`).

## Alur permintaan

1. Client memanggil `API_BASE` (`VITE_API_URL` + `/api`).
2. `@nadflix/shared` menambahkan `Authorization: Bearer <token>`, menerapkan timeout 20 detik, dan mengklasifikasi kegagalan: *offline*, *server tidak terjangkau*, *maintenance (503)*, atau 401.
3. `ConnectionBanner` menampilkan status + tombol **Coba Lagi** (cek `GET /api/health`); 401 mengembalikan pengguna ke login.
4. Backend: Helmet → CORS (allow-list termasuk origin Tauri) → maintenance → rate limit → route → error handler.

### Endpoint

`GET /api/health`, `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `GET /api/movies` (+ `/meta/filters`, `/meta/providers`), `GET /api/movies/:id`, `POST|PUT|DELETE /api/movies[/:id]` (admin). Kontrak tidak diubah dari versi sebelumnya; `/api/health` hanya bertambah field `apiVersion`.

## Keamanan

| Aspek | Penerapan |
|---|---|
| Password | bcrypt (cost 10); panjang 6–72 byte divalidasi |
| JWT | HS256 dikunci saat sign **dan** verify; masa berlaku 7 hari (`JWT_EXPIRES_IN`); role dibaca dari database tiap request, bukan dari token |
| Role/admin | `protect` + `admin` di backend untuk POST/PUT/DELETE film; menu admin di UI hanyalah kenyamanan |
| ADMIN_EMAIL | Hanya membuat admin **pertama** (saat belum ada admin). Setelah itu tidak berlaku. `ADMIN_BOOTSTRAP=false` mematikannya; admin lain via `npm run make-admin` |
| Validasi input | Tipe/format/panjang di auth; whitelist field + validasi di film; parameter query dipaksa string (anti injeksi operator MongoDB) |
| Login | Rate limit 30 percobaan / 15 menit per IP; pesan sama + hash pembanding agar tidak membocorkan email terdaftar |
| Transport | Build desktop production menolak `VITE_API_URL` non-HTTPS atau placeholder |
| CORS | Allow-list: `http://tauri.localhost`, `https://tauri.localhost`, `tauri://localhost`, dev, dan `CLIENT_URL` |
| CSP Tauri | `script-src 'self'`; `connect-src` hanya ke server pusat (disuntik otomatis dari `VITE_API_URL`) |
| Rahasia | Tidak ada rahasia di frontend/installer; `.env` dan `*.key` di `.gitignore`; kunci privat updater hanya sebagai GitHub Secret |

### Penyimpanan token (evaluasi)

| Opsi | Penilaian |
|---|---|
| `localStorage` (web) | Dipakai di web. Tersimpan sebagai teks di profil browser |
| `localStorage` di WebView2 (sebelumnya di desktop) | Teks biasa di `%LOCALAPPDATA%\com.nadflix.desktop` |
| `tauri-plugin-store` | Berkas JSON biasa; hanya memindahkan masalah, tidak terenkripsi |
| **Keyring OS (dipilih untuk desktop)** | Windows Credential Manager lewat crate `keyring`. Token dilindungi akun Windows dan tidak ada di profil WebView2 |

Implementasi: perintah Rust `token_get/token_set/token_clear` (`src-tauri/src/token.rs`) + `createKeyringStorage()` di `@nadflix/shared`. Bila keyring tidak tersedia, jatuh ke `localStorage` agar login tetap berfungsi; token lama dimigrasikan sekali lalu dihapus; logout menghapus di kedua tempat.

Batas yang jujur: bila ada XSS di WebView, skrip jahat masih bisa memanggil perintah token. CSP ketat (`script-src 'self'`) dan tidak ada konten remote adalah lapisan pertahanannya.

## Pembaruan

- **Backend**: deploy ulang server; client lama tetap jalan selama kontrak API kompatibel (`apiVersion` di `/api/health`).
- **Desktop**: Tauri Updater dengan tanda tangan digital, manifest `latest.json` di GitHub Releases. Aktif hanya pada build yang diberi kunci penandatangan. UI menampilkan versi dan tombol periksa pembaruan di footer.
