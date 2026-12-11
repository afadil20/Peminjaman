# Deploy SIPEDA: Netlify + Supabase

Netlify menjalankan halaman Next.js serta API Route, NextAuth, SSE, dan PDF. Supabase menyediakan PostgreSQL. Prisma mengakses PostgreSQL dari server Netlify. Akun aplikasi tersimpan di `public.users` dan dikelola oleh NextAuth.

## 1. Siapkan PostgreSQL Supabase

1. Untuk **proyek demo baru**, buka **Supabase → SQL Editor → New query**, salin seluruh isi [setup-demo.sql](../supabase/setup-demo.sql), lalu klik **Run** sekali. File ini sudah berisi skema, proteksi tabel, akun demo, dan delapan dokumen. Lanjut ke langkah 4 untuk koneksi database.
2. Untuk **proyek baru dengan data nyata**, jalankan dua file berikut di SQL Editor, berurutan:

   | Urutan | File SQL | Kegunaan |
   | --- | --- | --- |
   | 1 | [Skema SIPEDA](../prisma/migrations/20261211000000_init/migration.sql) | Tabel, enum, relasi, dan indeks |
   | 2 | [Proteksi Data API](../prisma/migrations/20261211000100_protect_data_api/migration.sql) | Aktifkan RLS dan cabut akses peran Data API untuk tabel SIPEDA |

3. Untuk proyek data nyata, gunakan [buat-akun.sql](../supabase/buat-akun.sql) untuk membuat akun dengan kata sandi sendiri. Jika kedua migration SQL sudah pernah berhasil dijalankan dan hanya perlu akun demo, jalankan [seed-demo.sql](../supabase/seed-demo.sql) saja.
4. Di Supabase, buka **Connect → Transaction pooler** dan salin URI untuk runtime. Gunakan host, region, project ref, dan password database dari proyek Anda. Tambahkan parameter Prisma berikut:

   ```dotenv
   DATABASE_URL="postgresql://postgres.PROJECT_REF:PASSWORD@POOLER_HOST:6543/postgres?schema=public&sslmode=require&pgbouncer=true&connection_limit=1&connect_timeout=10"
   ```

   Jika kata sandi mengandung karakter seperti `@`, `#`, `/`, `%`, atau `:`, lakukan URL encoding pada kata sandi di URI. Untuk menjalankan aplikasi lokal dengan Supabase, gunakan URI tersebut di `.env`, set `NEXTAUTH_URL=http://localhost:3000`, jalankan `npm.cmd run env:init`, lalu mulai ulang `npm.cmd run dev`. Docker tidak diperlukan bila memakai Supabase.

### Akun untuk data nyata

Gunakan `npm.cmd run auth:hash-password` untuk membuat hash bcrypt dari `SIPEDA_NEW_PASSWORD`. Contoh PowerShell 7, tanpa mencatat kata sandi di histori perintah:

```powershell
$env:SIPEDA_NEW_PASSWORD = Read-Host 'Kata sandi akun baru' -MaskInput
try { npm.cmd run auth:hash-password } finally { Remove-Item Env:SIPEDA_NEW_PASSWORD }
```

Isi nama, email, role, dan hash hasilnya di [buat-akun.sql](../supabase/buat-akun.sql), lalu jalankan di SQL Editor. Ulangi untuk setiap akun yang diperlukan. Variabel `SIPEDA_NEW_PASSWORD` hanya dipakai di komputer pengelola saat membuat hash.

### Riwayat migrasi Prisma

Untuk setup melalui SQL Editor, **jangan** menjalankan `db:deploy` terhadap database yang sama sebelum mencatat kedua migrasi sebagai sudah diterapkan. Jika perlu memakai Prisma CLI untuk migrasi berikutnya, gunakan URI **Session pooler** dari **Connect** (port `5432`, tanpa `pgbouncer=true`) sebagai `DATABASE_URL` di terminal administrasi. Setelah kedua SQL benar-benar sukses, jalankan:

```powershell
npx.cmd prisma migrate resolve --applied 20261211000000_init
npx.cmd prisma migrate resolve --applied 20261211000100_protect_data_api
```

Jika memilih `npm.cmd run db:deploy` sejak awal pada database kosong, Prisma sudah menjalankan kedua migration SQL dan mencatatnya. Tidak perlu membuka keduanya lagi di SQL Editor.

## 2. Hubungkan GitHub ke Netlify

1. Di Netlify, pilih **Add new project → Import an existing project → GitHub**. Pilih `afadil20/Peminjaman`, branch `main`. Adapter Next.js dideteksi otomatis. `netlify.toml` menetapkan build `npm run build`, direktori `.next`, dan Node.js 22.
2. Di **Project configuration → Environment variables**, buat tiga variabel berikut untuk konteks **Production**, dengan cakupan **Builds** dan **Functions**:

   | Variabel | Nilai |
   | --- | --- |
   | `DATABASE_URL` | URI Transaction pooler Supabase dari langkah 1 |
   | `NEXTAUTH_URL` | Origin publik Netlify, misalnya `https://sipeda-kantor.netlify.app` |
   | `NEXTAUTH_SECRET` | Secret acak khusus deployment ini: `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"` |

   Jangan commit URI atau secret. Jika nama situs atau domain berubah, ubah `NEXTAUTH_URL` dan deploy ulang.
3. Jalankan **Deploy project** atau **Trigger deploy**. Setelah selesai, buka `/masuk` di URL produksi. Untuk proyek demo, login dengan `admin@sipeda.test` dan `SipedaDemo!2026`. Gunakan `peminjam@sipeda.test` dan `warkah@sipeda.test` di dua sesi browser untuk menguji pengajuan, notifikasi, PDF, dan pengembalian.

Netlify menjalankan SSE dalam koneksi pendek; browser menyambung ulang secara otomatis dan server mengirim snapshot terbaru. Jika deploy belum bisa login, cek **Functions logs** dan cocokkan cakupan variabel: `P1001` menunjukkan database tidak terjangkau, `P1000` kredensial database ditolak, dan `P2021` tabel belum dibuat.

### Jika gagal pada tahap Install dependencies

Jika log berisi `Unknown binaryTarget native and no custom engine files were provided`, pastikan Netlify membangun revisi yang sudah menghapus `PRISMA_CLI_BINARY_TARGETS` dari `netlify.toml`. Jika variabel tersebut pernah ditambahkan di dashboard Netlify, hapus juga dari **Environment variables**. `binaryTargets` di `prisma/schema.prisma` tetap diperlukan.

Dari **Project overview → Deploys**, jalankan deploy terbaru dari branch `main` dengan opsi **Retry without cache** bila tersedia. Untuk project `stpeminjaman`, gunakan `NEXTAUTH_URL=https://stpeminjaman.netlify.app` jika itu domain produksinya. Jika masih gagal, buka **See the build log** dan salin bagian mulai dari error npm atau Prisma pertama hingga `Failed during stage`.
