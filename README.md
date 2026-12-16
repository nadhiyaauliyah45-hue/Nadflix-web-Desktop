# NADFLIX Desktop

Aplikasi katalog film yang juga menampilkan platform tempat menontonnya menurut negara. NADFLIX Desktop dibuat dengan **Tauri 2** dan **React**, dan berperan sebagai *client*: data pengguna dan film diambil dari server API.

> Praktikum Pemrograman Visual Desktop, Mata Kuliah Pemrograman Berbasis Platform
>
> **Nadhiya Auliyah Ramadhani** (240511160), Kelompok 3
> S1 Teknik Informatika, Fakultas Teknik, Universitas Muhammadiyah Cirebon, 2026

## Fitur

- Daftar, pencarian, filter, dan detail film
- Informasi platform tonton menurut negara
- Trailer dan tautan eksternal dibuka di browser default
- Bahasa Indonesia dan Inggris, tema gelap dan terang
- Menu Admin untuk menambah, mengubah, dan menghapus film (khusus akun admin)
- Token login disimpan di Windows Credential Manager (`localStorage` sebagai cadangan)
- Pemberitahuan saat server tidak dapat dihubungi

## Arsitektur

```
NADFLIX Desktop ─┐
                 ├── Express API (services/api) ── MongoDB Atlas
NADFLIX Website ─┘
```

Antarmuka berada di `packages/ui` dan dipakai bersama oleh desktop dan web. Fitur khusus desktop didaftarkan lewat `registerPlatform()`. Penjelasan lengkap ada di [docs/ARSITEKTUR.md](docs/ARSITEKTUR.md).

## Struktur Proyek

| Folder | Isi |
|---|---|
| `apps/desktop` | Aplikasi desktop (`src/`) dan inti Rust (`src-tauri/`) |
| `apps/web` | Versi website |
| `services/api` | Backend Express dan Mongoose |
| `packages/ui` | Halaman dan komponen React |
| `packages/shared` | Klien API, sesi/token, abstraksi platform |
| `packages/types`, `packages/config` | Tipe TypeScript dan konfigurasi bersama |

## Perintah Rust

| Perintah | Fungsi |
|---|---|
| `token_get` | Membaca token login |
| `token_set` | Menyimpan token login |
| `token_clear` | Menghapus token saat logout |

## Prasyarat

- Windows 10/11
- Node.js 20 atau lebih baru
- Rust stable terbaru
- Microsoft C++ Build Tools (workload *Desktop development with C++*)
- Database MongoDB Atlas

## Cara Menjalankan

1. Pasang dependensi dari folder utama.
   ```powershell
   npm run install:all
   ```
2. Siapkan konfigurasi server, lalu isi `services/api/.env` dengan nilai milikmu (`MONGO_URI`, `JWT_SECRET`, dan lainnya). Jangan commit file ini.
   ```powershell
   copy services\api\.env.example services\api\.env
   ```
3. Buat `apps/desktop/.env.development` berisi:
   ```
   VITE_API_URL=http://localhost:5000
   ```
4. Jalankan pada dua terminal terpisah.
   ```powershell
   npm run dev:api        # terminal 1
   npm run dev:desktop    # terminal 2
   ```

Kompilasi Rust pertama memerlukan waktu beberapa menit.

## Membuat Installer

Isi `apps/desktop/.env.production` dengan alamat server `https://`, lalu jalankan:

```powershell
npm run build:desktop
```

Konfigurasi proyek mendukung installer NSIS (`.exe`) dan MSI. Installer belum dibuat pada praktikum ini karena server belum memiliki alamat `https://`.

## Kendala dan Penanganan

| Kendala | Penyebab | Penanganan |
|---|---|---|
| `Access is denied (os error 5)` pada `link.exe` atau `rustc.exe` | Diduga diblokir antivirus | Tambahkan pengecualian antivirus untuk folder proyek dan Rust |
| `EBUSY` pada Vite | Vite memantau berkas terkunci di `src-tauri\target` | Kecualikan `src-tauri` dari pemantauan Vite |
| *Could not reach the server* | API tidak terjangkau | Jalankan `npm run dev:api`, lalu klik *Try again* |

## Hasil Pengujian Manual

| Skenario | Hasil |
|---|---|
| Menjalankan aplikasi | Sesuai |
| Server tidak terjangkau | Sesuai |
| Login dan logout | Sesuai |
| Pencarian dan detail film | Sesuai |
| Membuka trailer | Sesuai |
| Ganti bahasa dan tema | Sesuai |
| Buka ulang setelah login | Sesuai |

## Referensi

- [React](https://react.dev/)
- [Tauri: Calling Rust from the frontend](https://v2.tauri.app/de/develop/calling-rust/)
- [Tauri 2.0 stable release](https://v2.tauri.app/blog/tauri-20/)
