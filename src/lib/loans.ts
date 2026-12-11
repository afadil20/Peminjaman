import { randomUUID } from "node:crypto";
import { Prisma, type StatusDokumen } from "@prisma/client";
import type { z } from "zod";
import { ApiError } from "@/lib/api";
import { petugas, type CurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { JENIS } from "@/lib/labels";
import type { actionSchema, filterSchema, listSchema } from "@/lib/validation";

export const loanInclude = {
  dokumen: true,
  peminjam: { select: { nama: true } },
} satisfies Prisma.PeminjamanInclude;

export type Loan = Prisma.PeminjamanGetPayload<{ include: typeof loanInclude }>;

function loanScope(user: CurrentUser): Prisma.PeminjamanWhereInput {
  return petugas(user.role) ? {} : { peminjamId: user.id };
}

export async function getLoan(id: string, user: CurrentUser) {
  const loan = await db.peminjaman.findFirst({ where: { id, ...loanScope(user) }, include: loanInclude });
  if (!loan) throw new ApiError(404, "Peminjaman tidak ditemukan.");
  return loan;
}

export function createLoan(user: CurrentUser, dokumenId: string, keperluan: string) {
  return db.$transaction(async (tx) => {
    const [dokumen] = await tx.$queryRaw<{ status: StatusDokumen }[]>`
      SELECT "status" FROM "dokumen" WHERE "id" = ${dokumenId}::uuid FOR UPDATE
    `;
    if (!dokumen) throw new ApiError(404, "Dokumen tidak ditemukan.");
    if (dokumen.status === "DIPINJAM") throw new ApiError(409, "Dokumen sedang dipinjam.");

    const pending = await tx.peminjaman.findFirst({ where: { dokumenId, peminjamId: user.id, status: "MENUNGGU" }, select: { id: true } });
    if (pending) throw new ApiError(409, "Anda sudah mengajukan dokumen ini dan masih menunggu.");

    const tglAjukan = new Date();
    const tahun = new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "Asia/Jakarta" }).format(tglAjukan);
    const loan = await tx.peminjaman.create({
      data: { dokumenId, peminjamId: user.id, keperluan, tglAjukan, noPinjam: `SP-${tahun}-${randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase()}` },
      include: loanInclude,
    });

    const penerima = await tx.user.findMany({ where: { role: "PETUGAS_WARKAH" }, select: { id: true } });
    if (penerima.length) await tx.notifikasi.createMany({ data: penerima.map(({ id }) => ({ userId: id, peminjamanId: loan.id })) });
    await tx.auditLog.create({ data: { aktorId: user.id, peminjamanId: loan.id, aksi: "PENGAJUAN", detail: { statusBaru: "MENUNGGU", dokumenId } } });
    return loan;
  });
}

export function updateLoan(user: CurrentUser, id: string, input: z.infer<typeof actionSchema>) {
  return db.$transaction(async (tx) => {
    const loan = await tx.peminjaman.findUnique({ where: { id } });
    if (!loan) throw new ApiError(404, "Peminjaman tidak ditemukan.");

    const sebelum = input.aksi === "kembalikan" ? "DISERAHKAN" : "MENUNGGU";
    if (loan.status !== sebelum) throw new ApiError(409, "Status peminjaman sudah berubah. Muat ulang halaman.");

    const sekarang = new Date();
    let data: Prisma.PeminjamanUncheckedUpdateManyInput;
    let aksi: "PENYERAHAN" | "PENGEMBALIAN" | "PENOLAKAN";
    if (input.aksi === "serahkan") {
      const dokumen = await tx.dokumen.updateMany({ where: { id: loan.dokumenId, status: "TERSEDIA" }, data: { status: "DIPINJAM" } });
      if (!dokumen.count) throw new ApiError(409, "Dokumen sedang dipinjam dan belum bisa diserahkan.");
      data = { status: "DISERAHKAN", tglSerah: sekarang, penanggungJawabId: user.id, namaPenanggungJawab: input.namaPenanggungJawab };
      aksi = "PENYERAHAN";
    } else if (input.aksi === "kembalikan") {
      const dokumen = await tx.dokumen.updateMany({ where: { id: loan.dokumenId, status: "DIPINJAM" }, data: { status: "TERSEDIA" } });
      if (!dokumen.count) throw new ApiError(409, "Status dokumen sudah berubah. Muat ulang halaman.");
      data = { status: "DIKEMBALIKAN", tglKembali: sekarang };
      aksi = "PENGEMBALIAN";
    } else {
      data = { status: "DITOLAK" };
      aksi = "PENOLAKAN";
    }

    const changed = await tx.peminjaman.updateMany({ where: { id, status: sebelum }, data });
    if (!changed.count) throw new ApiError(409, "Status peminjaman sudah berubah. Muat ulang halaman.");
    await tx.auditLog.create({ data: {
      aktorId: user.id, peminjamanId: id, aksi,
      detail: { statusLama: sebelum, statusBaru: String(data.status), ...(input.aksi === "serahkan" && { namaPenanggungJawab: input.namaPenanggungJawab }) },
    } });
    return tx.peminjaman.findUniqueOrThrow({ where: { id }, include: loanInclude });
  });
}

const PAGE_SIZE = 10;

async function pagedLoans(where: Prisma.PeminjamanWhereInput, requested = 1, ascending = false) {
  const total = await db.peminjaman.count({ where });
  const halamanTerakhir = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const halaman = Math.min(requested, halamanTerakhir);
  const data = await db.peminjaman.findMany({
    where, include: loanInclude, take: PAGE_SIZE, skip: (halaman - 1) * PAGE_SIZE,
    orderBy: [{ tglAjukan: ascending ? "asc" : "desc" }, { id: "asc" }],
  });
  return { data, total, halaman, halamanTerakhir };
}

export function listLoans(user: CurrentUser, filter: z.infer<typeof listSchema>) {
  const where = { ...loanScope(user), ...(filter.status && { status: filter.status }) };
  return pagedLoans(where, filter.halaman, filter.status === "MENUNGGU");
}

export async function dashboard(user: CurrentUser, filter: z.infer<typeof filterSchema>) {
  const scope = loanScope(user);
  const find: Prisma.PeminjamanWhereInput = { ...scope };
  if (filter.status) find.status = filter.status;
  if (filter.jenis || filter.desa) find.dokumen = {
    ...(filter.jenis && { jenis: filter.jenis }),
    ...(filter.desa && { desa: { contains: filter.desa, mode: "insensitive" } }),
  };
  if (filter.dari || filter.sampai) {
    const until = filter.sampai ? new Date(`${filter.sampai}T00:00:00+07:00`) : null;
    if (until) until.setUTCDate(until.getUTCDate() + 1);
    find.tglAjukan = {
      ...(filter.dari && { gte: new Date(`${filter.dari}T00:00:00+07:00`) }),
      ...(until && { lt: until }),
    };
  }

  const activeFilter = { ...scope, status: "DISERAHKAN" as const };
  const [counts, aktif, totalAktif, riwayat] = await Promise.all([
    db.dokumen.groupBy({ by: ["jenis", "status"], _count: { _all: true } }),
    db.peminjaman.findMany({ where: activeFilter, include: loanInclude, orderBy: [{ tglSerah: "desc" }, { id: "asc" }], take: 5 }),
    db.peminjaman.count({ where: activeFilter }),
    pagedLoans(find, filter.halaman),
  ]);
  const ringkasan = JENIS.map((jenis) => {
    const tersedia = counts.find((row) => row.jenis === jenis && row.status === "TERSEDIA")?._count._all ?? 0;
    const dipinjam = counts.find((row) => row.jenis === jenis && row.status === "DIPINJAM")?._count._all ?? 0;
    return { jenis, tersedia, dipinjam, total: tersedia + dipinjam };
  });
  return { ringkasan, aktif, totalAktif, riwayat };
}
