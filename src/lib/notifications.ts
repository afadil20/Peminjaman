import { db } from "@/lib/db";

export async function getNotifications(userId: string) {
  const [data, belumDibaca] = await db.$transaction([
    db.notifikasi.findMany({
      where: { userId }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 20,
      select: { id: true, dibaca: true, createdAt: true, peminjaman: { select: {
        noPinjam: true, peminjam: { select: { nama: true } }, dokumen: { select: { jenis: true, nomor: true } },
      } } },
    }),
    db.notifikasi.count({ where: { userId, dibaca: false } }),
  ], { isolationLevel: "RepeatableRead" });
  return { data, belumDibaca };
}
