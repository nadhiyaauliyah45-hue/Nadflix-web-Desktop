# Deployment

Urutan yang benar: **(1) database → (2) backend online → (3) isi alamat server → (4) build desktop/web**.

## 1. MongoDB Atlas
1. Buat cluster dan user database (password kuat).
2. **Network Access**: izinkan IP server. Hosting serverless/PaaS memakai IP dinamis, biasanya `0.0.0.0/0` dengan password kuat.
3. Ambil connection string untuk `MONGO_URI`.

## 2. Environment variables backend (`services/api`)

| Variabel | Wajib | Keterangan |
|---|---|---|
| `MONGO_URI` | ya | Connection string Atlas |
| `JWT_SECRET` | ya | Minimal 32 karakter acak: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` |
| `JWT_EXPIRES_IN` | tidak | Default `7d` |
| `ADMIN_EMAIL` | tidak | Email admin **pertama** (hanya bila belum ada admin) |
| `ADMIN_BOOTSTRAP` | tidak | `false` mematikan jalur `ADMIN_EMAIL` |
| `TMDB_API_KEY` | untuk seed | Dipakai `npm run seed:200` |
| `CLIENT_URL` | tidak | Alamat website (CORS). Desktop sudah diizinkan otomatis |
| `MAINTENANCE_MODE` | tidak | `true` → semua `/api` membalas 503 + pesan maintenance |
| `PORT` | tidak | Default 5000 |

Lokal: salin `services/api/.env.example` menjadi `services/api/.env`. **Jangan commit `.env`.**

Admin pertama: daftar lewat aplikasi memakai `ADMIN_EMAIL` (segera setelah deploy, sebelum orang lain), atau daftar biasa lalu jalankan `npm run make-admin -- email@domain.com` dari PC yang punya `MONGO_URI`.

## 3. Deploy backend (pilih satu)

### A. Render (jalur yang diuji: install mandiri)
1. *New → Blueprint*, pilih repo. `render.yaml` memakai `rootDir: services/api`, `npm install`, `npm start`, health check `/api/health`.
2. Isi variabel rahasia di dashboard.
3. Alamat: `https://<nama>.onrender.com`. Paket gratis "tidur" saat sepi (permintaan pertama lambat; client akan menampilkan banner koneksi dan dapat dicoba ulang).

### B. Vercel (satu proyek: web + API di domain yang sama)
`vercel.json` memakai Rush: install `node common/scripts/install-run-rush.js install`, build `... build --to @nadflix/web`, output `apps/web/dist`, fungsi `api/index.js` membungkus `services/api`.
1. Import repo ke Vercel (root directory = root repo).
2. Isi variabel lingkungan backend di *Settings → Environment Variables*.
3. Alamat untuk desktop: `https://<project>.vercel.app` (tanpa `/api`).

Catatan: pelacakan dependensi fungsi diverifikasi dengan `@vercel/nft`, tetapi **deploy nyata ke Vercel belum diuji**. Jika bermasalah, pakai Render untuk API dan Vercel hanya untuk web (`VITE_API_URL` diarahkan ke Render).

### C. VPS (Ubuntu)
```bash
cd services/api && npm install --omit=dev
pm2 start server.js --name nadflix-api && pm2 save
# Nginx reverse proxy ke :5000, HTTPS: sudo certbot --nginx -d api.domainmu.com
```

Tes: `https://ALAMAT/api/health` → `{"status":"OK","ok":true,"apiVersion":1,...}`.

## 4. Data film
`cd services/api && npm run seed:200` (butuh `TMDB_API_KEY` dan `MONGO_URI` di `.env`). Aman diulang; film buatan admin tidak ditimpa. Atlas harus mengizinkan IP PC yang menjalankan seed.

## 5. GitHub Actions

| Workflow | Pemicu | Isi |
|---|---|---|
| `ci.yml` | push ke `main`, pull request | Rush install → build → test; `cargo check` + `cargo test` untuk Tauri |
| `release-desktop.yml` | tag `v*` / manual | Tes, build installer EXE + MSI di Windows, rilis ke GitHub Releases |

Pengaturan di *Settings → Secrets and variables → Actions*:

| Nama | Jenis | Isi |
|---|---|---|
| `VITE_API_URL` | Variable | Alamat server pusat, `https://...` tanpa `/api` |
| `TAURI_UPDATER_PUBKEY` | Variable | Kunci **publik** updater |
| `TAURI_SIGNING_PRIVATE_KEY` | **Secret** | Isi kunci **privat** updater |
| `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` | **Secret** | Password kunci (bila ada) |

Tanpa tiga nama terakhir, installer tetap dibuat tetapi **tanpa pembaruan otomatis**.

## 6. Merilis versi desktop + pembaruan otomatis

Sekali saja, buat kunci penandatangan:
```powershell
cd apps\desktop
npm run tauri signer generate -- -w $HOME\.tauri\nadflix.key
```
Simpan berkas `.key` (privat) di tempat aman, **jangan commit**. Salin isinya ke Secret `TAURI_SIGNING_PRIVATE_KEY`; isi berkas `.key.pub` ke Variable `TAURI_UPDATER_PUBKEY`. Kehilangan kunci privat berarti aplikasi terpasang tidak bisa diperbarui lagi.

Setiap rilis:
```powershell
npm --prefix apps/desktop run version:set -- 1.0.1     # samakan versi di 3 berkas
git commit -am "Rilis 1.0.1"
git tag v1.0.1
git push --follow-tags
```
Workflow membangun installer, menandatangani, membuat `latest.json`, dan melampirkan semuanya ke GitHub Release. Aplikasi terpasang memeriksa `https://github.com/<owner>/<repo>/releases/latest/download/latest.json`.

Syarat/batasan:
- Repository **harus publik** (endpoint harus dapat diakses tanpa login). Untuk repo privat, host `latest.json` di tempat lain dan set `TAURI_UPDATER_ENDPOINT`.
- Tag harus sama dengan versi aplikasi (`v1.0.1` ↔ `1.0.1`); workflow menolak bila berbeda.
- Pembaruan hanya berlaku untuk versi yang **sudah dibangun dengan updater aktif**. Rilis pertama berkunci harus dipasang manual.
- Installer belum memiliki sertifikat code signing Windows → SmartScreen menampilkan peringatan (klik *More info → Run anyway*). Ini terpisah dari tanda tangan updater.
