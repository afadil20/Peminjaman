# SIPEDA – Peminjaman Warkah

Aplikasi internal untuk peminjaman Surat Ukur (SU), Buku Tanah (BT), Gambar Ukur (GU), dan Peta Bidang Tanah (PBT). Menggunakan Next.js App Router, TypeScript, Tailwind CSS, PostgreSQL, Prisma, NextAuth, Server-Sent Events (SSE), dan `@react-pdf/renderer`.

## Jalankan lokal

Gunakan Node.js 22 dan PostgreSQL. `compose.yaml` menyediakan PostgreSQL 17 lokal. Untuk database Supabase dan hosting Netlify, ikuti [panduan deployment](docs/deploy-netlify-supabase.md).

1. Jalankan database (lewati perintah Docker jika PostgreSQL sudah berjalan), siapkan `.env`, lalu isi data demo. `env:init` membuat `.env` dari contoh bila belum ada dan mengisi `NEXTAUTH_SECRET` bila kosong. Untuk PostgreSQL sendiri, sesuaikan `DATABASE_URL` di `.env` sebelum migrasi.

   ```sh
   docker compose up -d --wait db
   npm ci
   npm run env:init
   npm run db:deploy
   npm run db:seed
   npm run dev
   ```

2. Buka [http://localhost:3000](http://localhost:3000). Di Windows PowerShell, gunakan `npm.cmd` jika `npm.ps1` diblokir.

Jika login gagal, pastikan database menyala, migrasi dan seed selesai, serta server Next.js dimulai ulang setelah perubahan `.env`. Pesan **Email atau kata sandi salah** berarti periksa akun seed dan kata sandi. Pesan **Database belum bisa diakses** berarti periksa `DATABASE_URL`, koneksi, atau tabel yang belum dibuat.

### Akun demo

Kata sandi semua akun demo: `SipedaDemo!2026`. Seed ditujukan untuk database demo atau pengujian.

| Role | Email | Akses |
| --- | --- | --- |
| Peminjam | `peminjam@sipeda.test` | Cari dan ajukan dokumen, lihat peminjaman sendiri, unduh tanda terima |
| Peminjam (kedua) | `peminjam2@sipeda.test` | Uji pemisahan data antar akun |
| Petugas Warkah | `warkah@sipeda.test` | Notifikasi pengajuan, proses penyerahan, penolakan, dan pengembalian |
| Admin | `admin@sipeda.test` | Dashboard dan pengelolaan permintaan Warkah |

Contoh dokumen tersedia untuk pengajuan: **SU · Sukamaju · 00012 · 2022**. Masuk sebagai Peminjam, cari dokumen, lalu isi keperluan. Buka sesi Petugas Warkah di jendela privat untuk melihat notifikasi masuk. Pilih **Serahkan**, isi nama penanggung jawab, dan unduh PDF. Dari tab **Sedang dipinjam**, pilih **Kembalikan** untuk membuat dokumen tersedia lagi.

## API REST

Semua endpoint di bawah memakai sesi NextAuth. Peminjam hanya dapat mengakses detail dan PDF peminjaman miliknya.

| Metode | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/api/dokumen?jenis=SU&desa=Sukamaju&nomor=00012&tahun=2022` | Cari dokumen |
| GET | `/api/peminjaman?status=MENUNGGU&halaman=1` | Daftar permintaan yang dapat diakses |
| POST | `/api/peminjaman` | Ajukan sebagai Peminjam; JSON `{ "dokumenId": "…", "keperluan": "…" }` |
| GET | `/api/peminjaman/{id}` | Detail permintaan |
| PATCH | `/api/peminjaman/{id}` | Petugas/Admin: `{ "aksi": "serahkan", "namaPenanggungJawab": "…" }`, `{ "aksi": "kembalikan" }`, atau `{ "aksi": "tolak" }` |
| GET | `/api/peminjaman/{id}/tanda-terima` | Unduh PDF setelah serah, termasuk setelah kembali |
| GET | `/api/dashboard` | Ringkasan dan riwayat; filter `jenis`, `desa`, `dari`, `sampai`, `status`, `halaman` |
| GET / PATCH | `/api/notifikasi` | Daftar notifikasi; tandai dibaca dengan `{ "id": "…" }` atau `{}` untuk semua |
| GET | `/api/notifikasi/stream` | SSE dengan event `notifikasi` |

Pengajuan berstatus `MENUNGGU` sampai diproses. Dokumen baru berubah menjadi `DIPINJAM` saat diserahkan. Transaksi dan indeks unik parsial mencegah dua penyerahan aktif untuk satu dokumen. Pengajuan, penyerahan, pengembalian, dan penolakan mencatat aktor, waktu, dan perubahan status dalam `audit_log`. `penanggung_jawab_id` menunjuk akun Petugas/Admin yang memproses penyerahan; nama yang dimasukkan tersimpan untuk tanda terima.

Tanggal riwayat memakai waktu pengajuan (WIB). Stream SSE membaca perubahan dari PostgreSQL tiap 2 detik, sehingga tetap bekerja antar instans aplikasi. Untuk deployment, tetapkan `NEXTAUTH_URL` ke URL publik dan nonaktifkan buffering SSE di reverse proxy.

## Verifikasi

```sh
npm run typecheck
npm run build
```

Dengan aplikasi berjalan dan database demo sudah di-seed, jalankan `npm run test:integration`. Tes membuat dokumen unik sementara, lalu menghapus data yang dibuatnya. Gunakan DB demo terpisah; `DATABASE_URL` harus menunjuk ke database yang dipakai server. `SIPEDA_TEST_URL` opsional (default `http://localhost:3000`).
