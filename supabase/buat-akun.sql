-- Isi nama, email, role, dan hash bcrypt. Jika email sudah ada, akun tidak diubah.
DO $$
DECLARE
  nama_baru text := 'GANTI_NAMA';
  email_baru text := lower(trim('GANTI_EMAIL'));
  role_baru public."Role" := 'ADMIN'; -- ADMIN / PETUGAS_WARKAH / PEMINJAM
  hash_baru text := 'GANTI_DENGAN_HASH_BCRYPT';
BEGIN
  IF nama_baru = 'GANTI_NAMA' OR position('@' IN email_baru) = 0
    OR hash_baru !~ '^\$2[aby]\$[0-9]{2}\$[./A-Za-z0-9]{53}$' THEN
    RAISE EXCEPTION 'Isi nama, email, serta hash bcrypt yang valid.';
  END IF;

  INSERT INTO public.users (id, nama, email, role, password_hash)
  VALUES (gen_random_uuid(), nama_baru, email_baru, role_baru, hash_baru)
  ON CONFLICT (email) DO NOTHING;
END $$;
