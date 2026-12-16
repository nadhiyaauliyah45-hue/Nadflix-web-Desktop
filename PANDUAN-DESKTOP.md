# NADFLIX Desktop: Panduan Windows (VS Code + PowerShell)

NADFLIX Desktop adalah **client** Windows (Tauri 2). Semua data berasal dari satu server pusat; installer **tidak** berisi backend, `.env`, atau database, dan PC pengguna **tidak** butuh Node.js, Rust, atau MongoDB.

## 0. Wajib dulu: ganti kredensial yang pernah terkirim di chat

Isi `.env` lama (password MongoDB, `JWT_SECRET`, `TMDB_API_KEY`) pernah ditempel di chat. Anggap bocor:

1. **MongoDB Atlas** → Database Access → *Edit Password*, lalu perbarui `MONGO_URI`.
2. **JWT_SECRET** baru: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` (semua pengguna akan logout, itu normal).
3. **TMDB**: buat ulang API key.
4. Nilai baru hanya di `services/api/.env` (lokal, tidak di-commit) dan di Environment Variables hosting.

## 1. Instal tool

| Tool | Catatan |
|---|---|
| Node.js 20 LTS atau lebih baru | nodejs.org |
| **Rust stable terbaru** | rustup.rs. Crate Tauri terbaru butuh Rust ≥ 1.92; jika lama: `rustup update stable` |
| Microsoft C++ Build Tools | Workload **Desktop development with C++** |
| WebView2 | Sudah ada di Windows 10/11 modern (installer memasangnya bila belum ada) |
| VS Code | Ekstensi yang direkomendasikan muncul otomatis (Tauri, rust-analyzer, Tailwind) |

Cek di PowerShell baru: `node -v`, `rustc --version`.
Rush global **tidak wajib** (skrip repo mengunduhnya sendiri). Opsional: `npm i -g @microsoft/rush`.

## 2. Pasang dependensi

Buka folder repo di VS Code, buka terminal PowerShell:

```powershell
npm run install:all
```

Jalankan ulang bila `git pull` membawa perubahan dependensi. Setelah **mengubah** `package.json`, jalankan `npm run update:deps` lalu commit `common/config/rush/pnpm-lock.yaml`.

## 3. Menjalankan di VS Code (development)

```powershell
copy services\api\.env.example services\api\.env     # isi MONGO_URI, JWT_SECRET, dst.
```

Tiga terminal (atau `Terminal → Run Task...`: *API (dev)*, *Web (dev)*, *Desktop (dev)*):

```powershell
npm run dev:api        # API  http://localhost:5000
npm run dev:web        # Web  http://localhost:5173
npm run dev:desktop    # Jendela NADFLIX Desktop
```

Kompilasi Rust pertama 5–15 menit; selanjutnya cepat. Desktop development memakai `apps/desktop/.env.development` (`VITE_API_URL=http://localhost:5000`).

## 4. Alamat server pusat (`VITE_API_URL`)

Edit **`apps/desktop/.env.production`**:

```
VITE_API_URL=https://ALAMAT-SERVER-KAMU
```

- Wajib `https://`, **tanpa `/api`** di belakang (ditambahkan otomatis).
- Hanya alamat publik; jangan isi rahasia (semua `VITE_*` tertanam di aplikasi).
- Otomatis dimasukkan ke CSP Tauri; cukup diisi di satu tempat.
- Selama masih placeholder atau bukan HTTPS, `npm run build:desktop` **berhenti dengan pesan jelas**.

Backend harus online lebih dulu: lihat [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## 5. Membuat installer (EXE + MSI)

### A. Di PC Windows sendiri
```powershell
npm run build:desktop
```
Hasil di `apps\desktop\src-tauri\target\release\bundle\`:
- `nsis\NADFLIX Desktop_1.0.0_x64-setup.exe` ← dibagikan ke pengguna
- `msi\NADFLIX Desktop_1.0.0_x64_en-US.msi`

### B. Di cloud (tanpa pasang Rust)
GitHub → *Actions → Release NADFLIX Desktop (Windows) → Run workflow*. Isi variabel `VITE_API_URL` di *Settings → Secrets and variables → Actions → Variables*. Unduh artifact `NADFLIX-Desktop-Windows`. Rilis resmi dan pembaruan otomatis: lihat bagian 7 dan [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#6-merilis-versi-desktop--pembaruan-otomatis).

## 6. Instal di PC lain

1. Salin `...-setup.exe` (flashdisk, Drive, atau GitHub Releases).
2. Jalankan. Installer per-pengguna (tanpa hak admin). Cari **NADFLIX Desktop** di Start Menu (shortcut Desktop dibuat bila installer menawarkannya; verifikasi saat instal pertama).
3. PC target hanya butuh internet.
4. **SmartScreen** menampilkan peringatan karena installer belum memakai sertifikat code signing Windows: klik *More info → Run anyway*.

Login disimpan di **Windows Credential Manager** (bukan berkas teks). Logout menghapusnya.

## 7. Versi dan pembaruan

- Versi tampil di footer aplikasi ("NADFLIX Desktop v1.0.0").
- Bila build dilengkapi kunci penandatangan, aplikasi memeriksa versi baru saat dibuka, dan tombol **Periksa pembaruan / Perbarui & mulai ulang** muncul di footer.
- Update **backend** tidak memerlukan install ulang desktop selama API kompatibel.
- Rilis baru: `npm --prefix apps/desktop run version:set -- 1.0.1`, commit, `git tag v1.0.1`, `git push --follow-tags`.

## 8. Troubleshooting

| Masalah | Penyebab umum |
|---|---|
| `build:desktop` berhenti "VITE_API_URL masih placeholder" | Isi `apps/desktop/.env.production` dengan alamat server asli (https) |
| `requires rustc 1.92` | `rustup update stable` |
| Build gagal `link.exe` | C++ Build Tools belum terpasang |
| Layar putih | Jalankan `npm run build`; cek `apps/desktop/dist`; pastikan versi terbaru kode (HashRouter dipakai otomatis di desktop) |
| Banner "tidak dapat menghubungi server" | Server mati/URL salah/internet putus. Buka `https://ALAMAT/api/health` di browser, lalu **Coba Lagi** |
| "Network Error" / CORS | Backend lama: pastikan `services/api/app.js` terbaru (origin `http://tauri.localhost`) |
| Request diblokir CSP | `VITE_API_URL` berbeda saat build; build ulang |
| Login gagal di production | `MONGO_URI`/`JWT_SECRET` belum diisi di hosting; Atlas Network Access; cek `/api/health` |
| Tidak bisa jadi admin | `ADMIN_EMAIL` hanya untuk admin pertama; gunakan `npm run make-admin -- email@domain.com` |
| `pnpm-lock.yaml` tidak sinkron saat CI | Jalankan `npm run update:deps` lalu commit lockfile |
| Pembaruan otomatis tidak muncul | Build tanpa kunci penandatangan, repo privat, atau tag ≠ versi (lihat docs/DEPLOYMENT.md) |

## 9. Checklist uji manual (wajib sebelum dibagikan)

Pengujian otomatis tidak menggantikan ini. Lihat juga [docs/PENGUJIAN.md](docs/PENGUJIAN.md).

- [ ] `npm run dev:desktop` membuka jendela, bukan layar putih
- [ ] Register, login, logout; tutup lalu buka lagi (sesi sesuai harapan)
- [ ] Home, katalog, pencarian, semua filter, detail film, info platform streaming
- [ ] Trailer / Tonton / Situs resmi membuka **browser default**, satu tab saja
- [ ] Bahasa ID/EN dan Dark/Light tersimpan setelah aplikasi ditutup
- [ ] Admin: tambah, edit, hapus film; user biasa tidak melihat menu Admin
- [ ] Matikan internet → banner offline; nyalakan → **Coba Lagi** memulihkan
- [ ] `MAINTENANCE_MODE=true` → pesan maintenance; `false` → pulih
- [ ] Installer terpasang di PC bersih; ikon NADFLIX di Start Menu/taskbar
- [ ] **Multi-PC**: PC-1 menambah film → PC-2 (dan website) melihatnya setelah muat ulang
- [ ] Windows Credential Manager berisi entri `com.nadflix.desktop`; hilang setelah logout
