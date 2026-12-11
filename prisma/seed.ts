import { PrismaClient, type JenisDokumen, type Role } from "@prisma/client";
import { hash } from "bcryptjs";

const db = new PrismaClient();

async function seed() {
  const passwordHash = await hash("SipedaDemo!2026", 12);
  const addUser = (nama: string, email: string, role: Role) => db.user.upsert({
    where: { email }, update: {}, create: { nama, email, role, passwordHash },
  });
  const [peminjam, petugas] = await Promise.all([
    addUser("Ayu Pratiwi", "peminjam@sipeda.test", "PEMINJAM"),
    addUser("Raka Pratama", "warkah@sipeda.test", "PETUGAS_WARKAH"),
    addUser("Dewi Lestari", "admin@sipeda.test", "ADMIN"),
    addUser("Bagus Santoso", "peminjam2@sipeda.test", "PEMINJAM"),
  ]);
  const daftar: Array<[JenisDokumen, string, string, number, string]> = [
    ["SU", "Sukamaju", "00012", 2022, "Rak A-01 / Boks 03"],
    ["BT", "Sukamaju", "00108", 2021, "Rak B-02 / Boks 04"],
    ["GU", "Mekarsari", "00037", 2023, "Rak C-01 / Boks 02"],
    ["PBT", "Cibiru", "00005", 2024, "Rak D-01 / Boks 01"],
    ["SU", "Mekarsari", "00043", 2023, "Rak A-02 / Boks 01"],
    ["BT", "Cibiru", "00114", 2020, "Rak B-03 / Boks 02"],
    ["GU", "Sukamaju", "00059", 2022, "Rak C-01 / Boks 03"],
    ["PBT", "Mekarsari", "00008", 2023, "Rak D-02 / Boks 01"],
  ];
  const docs = await Promise.all(daftar.map(([jenis, desa, nomor, tahun, lokasiArsip]) => db.dokumen.upsert({
    where: { jenis_desa_nomor_tahun: { jenis, desa, nomor, tahun } }, update: {}, create: { jenis, desa, nomor, tahun, lokasiArsip },
  })));

  const lalu = (hari: number) => new Date(Date.now() - hari * 86_400_000);
  await db.$transaction(async (tx) => {
    const contoh = [
      { noPinjam: "SP-DEMO-001", dokumenId: docs[4].id, keperluan: "Pemeriksaan berkas permohonan pengukuran ulang.", status: "MENUNGGU" as const, tglAjukan: lalu(1) },
      { noPinjam: "SP-DEMO-002", dokumenId: docs[5].id, keperluan: "Pencocokan data buku tanah untuk layanan peralihan hak.", status: "DISERAHKAN" as const, tglAjukan: lalu(5), tglSerah: lalu(4) },
      { noPinjam: "SP-DEMO-003", dokumenId: docs[6].id, keperluan: "Pemeriksaan data ukur historis.", status: "DIKEMBALIKAN" as const, tglAjukan: lalu(12), tglSerah: lalu(11), tglKembali: lalu(8) },
    ];
    for (const item of contoh) {
      if (await tx.peminjaman.findUnique({ where: { noPinjam: item.noPinjam } })) continue;
      if (item.status === "DISERAHKAN") {
        const changed = await tx.dokumen.updateMany({ where: { id: item.dokumenId, status: "TERSEDIA" }, data: { status: "DIPINJAM" } });
        if (!changed.count) continue;
      }
      const loan = await tx.peminjaman.create({ data: {
        ...item, peminjamId: peminjam.id,
        ...(item.tglSerah && { penanggungJawabId: petugas.id, namaPenanggungJawab: petugas.nama }),
      } });
      if (item.status === "MENUNGGU") await tx.notifikasi.create({ data: { userId: petugas.id, peminjamanId: loan.id, createdAt: item.tglAjukan } });
      await tx.auditLog.create({ data: { aktorId: peminjam.id, peminjamanId: loan.id, aksi: "PENGAJUAN", detail: { statusBaru: "MENUNGGU" }, createdAt: item.tglAjukan } });
      if (item.tglSerah) await tx.auditLog.create({ data: { aktorId: petugas.id, peminjamanId: loan.id, aksi: "PENYERAHAN", detail: { statusLama: "MENUNGGU", statusBaru: "DISERAHKAN" }, createdAt: item.tglSerah } });
      if (item.tglKembali) await tx.auditLog.create({ data: { aktorId: petugas.id, peminjamanId: loan.id, aksi: "PENGEMBALIAN", detail: { statusLama: "DISERAHKAN", statusBaru: "DIKEMBALIKAN" }, createdAt: item.tglKembali } });
    }
  });
  console.log("Seed SIPEDA selesai.");
}

seed().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => db.$disconnect());
