-- Data demo untuk lingkungan uji. Kata sandi akun: SipedaDemo!2026
-- Jalankan setelah kedua migration.sql. Aman dijalankan ulang tanpa reset kata sandi/status.
BEGIN;

CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
SET LOCAL search_path = public, extensions, pg_catalog;

WITH akun(nama, email, role) AS (
  VALUES
    ('Ayu Pratiwi', 'peminjam@sipeda.test', 'PEMINJAM'),
    ('Bagus Santoso', 'peminjam2@sipeda.test', 'PEMINJAM'),
    ('Raka Pratama', 'warkah@sipeda.test', 'PETUGAS_WARKAH'),
    ('Dewi Lestari', 'admin@sipeda.test', 'ADMIN')
)
INSERT INTO public.users (id, nama, email, role, password_hash)
SELECT gen_random_uuid(), nama, email, role::public."Role", crypt('SipedaDemo!2026', gen_salt('bf', 12))
FROM akun
ON CONFLICT (email) DO NOTHING;

WITH arsip(jenis, desa, nomor, tahun, lokasi_arsip) AS (
  VALUES
    ('SU', 'Sukamaju', '00012', 2022, 'Rak A-01 / Boks 03'),
    ('BT', 'Sukamaju', '00108', 2021, 'Rak B-02 / Boks 04'),
    ('GU', 'Mekarsari', '00037', 2023, 'Rak C-01 / Boks 02'),
    ('PBT', 'Cibiru', '00005', 2024, 'Rak D-01 / Boks 01'),
    ('SU', 'Mekarsari', '00043', 2023, 'Rak A-02 / Boks 01'),
    ('BT', 'Cibiru', '00114', 2020, 'Rak B-03 / Boks 02'),
    ('GU', 'Sukamaju', '00059', 2022, 'Rak C-01 / Boks 03'),
    ('PBT', 'Mekarsari', '00008', 2023, 'Rak D-02 / Boks 01')
)
INSERT INTO public.dokumen (id, jenis, desa, nomor, tahun, lokasi_arsip)
SELECT gen_random_uuid(), jenis::public."JenisDokumen", desa, nomor, tahun, lokasi_arsip
FROM arsip
ON CONFLICT (jenis, desa, nomor, tahun) DO NOTHING;

COMMIT;
