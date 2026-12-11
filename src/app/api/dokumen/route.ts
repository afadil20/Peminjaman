import { api, requireUser } from "@/lib/api";
import { db } from "@/lib/db";
import { searchSchema } from "@/lib/validation";

export function GET(request: Request) {
  return api(async () => {
    await requireUser();
    const { jenis, desa, nomor, tahun } = searchSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    const data = await db.dokumen.findMany({
      where: { jenis, desa: { equals: desa, mode: "insensitive" }, nomor: { equals: nomor, mode: "insensitive" }, tahun },
      orderBy: { id: "asc" },
    });
    return Response.json({ data });
  });
}
