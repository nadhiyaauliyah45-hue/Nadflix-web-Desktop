# Audit dan Daftar Perubahan

## A. Temuan audit (sebelum perubahan) dan statusnya

| # | Area | Temuan | Status |
|---|---|---|---|
| 1 | Keamanan | `ADMIN_EMAIL`: siapa pun yang mendaftar dengan email itu **sebelum pemilik** mendaftar otomatis menjadi admin (email tidak diverifikasi) | **Diperbaiki**: hanya admin pertama; `ADMIN_BOOTSTRAP`, `make-admin`; tes |
| 2 | Keamanan | Input auth tidak divalidasi tipe/panjang (objek/array → 500; password >72 byte terpotong bcrypt) | **Diperbaiki**; tes |
| 3 | Keamanan | JWT tanpa pembatasan algoritma saat verifikasi; header `Authorization` diparse longgar | **Diperbaiki** (HS256 dikunci, Bearer ketat); tes alg none/HS512/kedaluwarsa |
| 4 | Keamanan | Waktu respons login membedakan email terdaftar dan tidak | **Diperbaiki** (hash pembanding) |
| 5 | Keamanan | Login/register hanya dibatasi limit umum 300/menit | **Diperbaiki** (30 / 15 menit); tes |
| 6 | Keamanan | Parameter query film bisa membawa operator MongoDB (`genre[$ne]=`); `year=abc` → 500 | **Diperbaiki**; tes |
| 7 | Desktop | CORS tidak mengenal origin Tauri; link eksternal terbuka di jendela app; tidak ada penanganan offline/maintenance | **Diperbaiki** |
| 8 | Desktop | Token di `localStorage` (teks biasa di profil WebView2) | **Diperbaiki**: Windows Credential Manager + fallback + migrasi |
| 9 | Arsitektur | Dependensi backend diduplikasi di `package.json` root hanya demi Vercel; tidak ada tes; CI hanya build desktop | **Diperbaiki**: Rush, tes, CI |
| 10 | Arsitektur | Google Fonts dimuat dari internet (tidak tampil sama saat offline) | **Diperbaiki**: font lokal |
| 11 | Konfigurasi | `README` menyebut `.env.example` yang tidak ada | **Diperbaiki** |
| 12 | Backend | Endpoint baca film (`GET /api/movies`) publik | **Dipertahankan** (perilaku asli, kontrak API tidak diubah); tulis/ubah/hapus tetap admin-only |
| 13 | Backend | JWT 7 hari tanpa refresh/revokasi per-token | **Belum**: dapat dikonfigurasi (`JWT_EXPIRES_IN`); pencabutan role langsung berlaku karena role dibaca dari DB |

## B. Struktur final

Lihat [README.md](../README.md#struktur). Pemetaan dari struktur lama:

| Lama | Baru |
|---|---|
| `server/` | `services/api/` |
| `client/src/{components,pages,context,i18n,styles,utils,constants,App}` | `packages/ui/src/` |
| `client/public/` | `packages/ui/public/` (dipakai bersama web & desktop) |
| `client/src/services/{api,session,platform}.js` | `packages/shared/src/{api,session,platform}.ts` |
| `client/src-tauri/`, `client/scripts/` | `apps/desktop/src-tauri/`, `apps/desktop/scripts/` |
| `client/` (web) | `apps/web/` |
| `client/{vite,tailwind,postcss}.config.js` | `packages/config/src/` |

## C. Daftar file

**Dibuat**: `rush.json`, `common/**` (konfigurasi & skrip Rush, lockfile pnpm), `package.json` (root), `packages/{types,config,shared,ui}/**` (paket baru + tes), `apps/web/**`, `apps/desktop/{src,scripts,tests,.env.*}`, `apps/desktop/src-tauri/src/token.rs`, `services/api/{utils/token.js,scripts/makeAdmin.js,tests/*,.env.example}`, `.github/workflows/{ci,release-desktop}.yml`, `.vscode/*`, `docs/*`.

**Diubah**: `services/api/{app.js,server.js,config/env.js,middleware/auth.js,routes/auth.js,routes/movies.js,package.json}`, `apps/desktop/src-tauri/{Cargo.toml,Cargo.lock,tauri.conf.json,capabilities/default.json,src/lib.rs}`, `packages/ui/src/**` (impor ke `@nadflix/shared`, `mount.jsx`, `DesktopStatus`, terjemahan update), `vercel.json`, `render.yaml`, `api/index.js`, `README.md`, `PANDUAN-DESKTOP.md`, `.gitignore`.

**Dihapus**: `client/` (dipecah ke `apps/web`, `apps/desktop`, `packages/*`), `server/` (dipindah), `.github/workflows/build-desktop.yml` (diganti `release-desktop.yml`), `package-lock.json` lama (diganti lockfile pnpm Rush), dependensi backend duplikat di `package.json` root.

**Tidak diubah**: desain/identitas visual, komponen dan halaman, model data, skema database, endpoint API, data pengguna dan film.
