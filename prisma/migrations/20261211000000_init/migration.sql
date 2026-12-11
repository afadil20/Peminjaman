CREATE TYPE "Role" AS ENUM ('PEMINJAM', 'PETUGAS_WARKAH', 'ADMIN');
CREATE TYPE "JenisDokumen" AS ENUM ('SU', 'BT', 'GU', 'PBT');
CREATE TYPE "StatusDokumen" AS ENUM ('TERSEDIA', 'DIPINJAM');
CREATE TYPE "StatusPeminjaman" AS ENUM ('MENUNGGU', 'DISERAHKAN', 'DIKEMBALIKAN', 'DITOLAK');
CREATE TYPE "AksiAudit" AS ENUM ('PENGAJUAN', 'PENYERAHAN', 'PENGEMBALIAN', 'PENOLAKAN');

CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "nama" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'PEMINJAM',
    "password_hash" TEXT NOT NULL,
    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "dokumen" (
    "id" UUID NOT NULL,
    "jenis" "JenisDokumen" NOT NULL,
    "desa" TEXT NOT NULL,
    "nomor" TEXT NOT NULL,
    "tahun" INTEGER NOT NULL,
    "lokasi_arsip" TEXT NOT NULL,
    "status" "StatusDokumen" NOT NULL DEFAULT 'TERSEDIA',
    CONSTRAINT "dokumen_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "peminjaman" (
    "id" UUID NOT NULL,
    "no_pinjam" TEXT NOT NULL,
    "dokumen_id" UUID NOT NULL,
    "peminjam_id" UUID NOT NULL,
    "keperluan" TEXT NOT NULL,
    "status" "StatusPeminjaman" NOT NULL DEFAULT 'MENUNGGU',
    "penanggung_jawab_id" UUID,
    "nama_penanggung_jawab" TEXT,
    "tgl_ajukan" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tgl_serah" TIMESTAMPTZ(3),
    "tgl_kembali" TIMESTAMPTZ(3),
    CONSTRAINT "peminjaman_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "notifikasi" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "peminjaman_id" UUID NOT NULL,
    "dibaca" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "notifikasi_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "audit_log" (
    "id" UUID NOT NULL,
    "aktor_id" UUID NOT NULL,
    "peminjaman_id" UUID NOT NULL,
    "aksi" "AksiAudit" NOT NULL,
    "detail" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE UNIQUE INDEX "dokumen_jenis_desa_nomor_tahun_key" ON "dokumen"("jenis", "desa", "nomor", "tahun");
CREATE INDEX "dokumen_jenis_status_idx" ON "dokumen"("jenis", "status");
CREATE UNIQUE INDEX "peminjaman_no_pinjam_key" ON "peminjaman"("no_pinjam");
CREATE INDEX "peminjaman_status_tgl_ajukan_idx" ON "peminjaman"("status", "tgl_ajukan");
CREATE INDEX "peminjaman_peminjam_id_tgl_ajukan_idx" ON "peminjaman"("peminjam_id", "tgl_ajukan");
CREATE INDEX "peminjaman_dokumen_id_status_idx" ON "peminjaman"("dokumen_id", "status");
CREATE UNIQUE INDEX "peminjaman_satu_serah_per_dokumen" ON "peminjaman"("dokumen_id") WHERE "status" = 'DISERAHKAN';
CREATE INDEX "notifikasi_user_id_created_at_idx" ON "notifikasi"("user_id", "created_at");
CREATE INDEX "notifikasi_user_id_dibaca_idx" ON "notifikasi"("user_id", "dibaca");
CREATE INDEX "audit_log_peminjaman_id_created_at_idx" ON "audit_log"("peminjaman_id", "created_at");

ALTER TABLE "peminjaman" ADD CONSTRAINT "peminjaman_dokumen_id_fkey" FOREIGN KEY ("dokumen_id") REFERENCES "dokumen"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "peminjaman" ADD CONSTRAINT "peminjaman_peminjam_id_fkey" FOREIGN KEY ("peminjam_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "peminjaman" ADD CONSTRAINT "peminjaman_penanggung_jawab_id_fkey" FOREIGN KEY ("penanggung_jawab_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "notifikasi" ADD CONSTRAINT "notifikasi_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "notifikasi" ADD CONSTRAINT "notifikasi_peminjaman_id_fkey" FOREIGN KEY ("peminjaman_id") REFERENCES "peminjaman"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_aktor_id_fkey" FOREIGN KEY ("aktor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_peminjaman_id_fkey" FOREIGN KEY ("peminjaman_id") REFERENCES "peminjaman"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
