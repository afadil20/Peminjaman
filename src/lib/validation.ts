import { z } from "zod";
import { JENIS, STATUS_PINJAM } from "@/lib/labels";

const text = (label: string, min: number, max: number) => z.string().trim()
  .min(min, `${label} minimal ${min} karakter.`).max(max, `${label} maksimal ${max} karakter.`);

export const uuid = z.uuid("ID tidak valid.");
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email("Alamat email tidak valid.")),
  password: z.string().min(1).refine((value) => new TextEncoder().encode(value).length <= 72),
});
export const searchSchema = z.object({
  jenis: z.enum(JENIS, { error: "Pilih jenis dokumen." }),
  desa: text("Desa / kelurahan", 2, 100),
  nomor: text("Nomor dokumen", 1, 40),
  tahun: z.string().trim().regex(/^\d{4}$/, "Tahun harus 4 digit.").transform(Number)
    .pipe(z.number().int().min(1900, "Tahun minimal 1900.").max(new Date().getFullYear(), "Tahun tidak boleh di masa depan.")),
});
export const requestSchema = z.object({ dokumenId: uuid, keperluan: text("Keperluan", 5, 500) });
export const actionSchema = z.discriminatedUnion("aksi", [
  z.object({ aksi: z.literal("serahkan"), namaPenanggungJawab: text("Nama penanggung jawab", 2, 100) }),
  z.object({ aksi: z.literal("kembalikan") }),
  z.object({ aksi: z.literal("tolak") }),
]);

const optionalDate = z.union([z.iso.date({ error: "Tanggal tidak valid." }), z.literal("")]).optional();
const optionalJenis = z.union([z.enum(JENIS), z.literal("")]).optional();
const optionalStatus = z.union([z.enum(STATUS_PINJAM), z.literal("")]).optional();
const page = z.string().regex(/^\d{1,6}$/).transform(Number).pipe(z.number().int().min(1)).optional();

export const filterSchema = z.object({
  jenis: optionalJenis,
  desa: z.string().trim().max(100).optional(),
  dari: optionalDate,
  sampai: optionalDate,
  status: optionalStatus,
  halaman: page,
}).refine((value) => !(value.dari && value.sampai && value.dari > value.sampai), {
  message: "Tanggal akhir tidak boleh sebelum tanggal awal.",
  path: ["sampai"],
});

export const listSchema = z.object({ status: optionalStatus, halaman: page });
