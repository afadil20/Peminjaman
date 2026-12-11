import { z } from "zod";
import { api, ApiError, jsonBody, requireUser } from "@/lib/api";
import { db } from "@/lib/db";
import { getNotifications } from "@/lib/notifications";
import { uuid } from "@/lib/validation";

export function GET() {
  return api(async () => {
    const user = await requireUser(["PETUGAS_WARKAH"]);
    return Response.json(await getNotifications(user.id));
  });
}

export function PATCH(request: Request) {
  return api(async () => {
    const user = await requireUser(["PETUGAS_WARKAH"]);
    const { id } = z.object({ id: uuid.optional() }).strict().parse(await jsonBody(request));
    const result = await db.notifikasi.updateMany({ where: { userId: user.id, ...(id ? { id } : { dibaca: false }) }, data: { dibaca: true } });
    if (id && !result.count) throw new ApiError(404, "Notifikasi tidak ditemukan.");
    return Response.json(await getNotifications(user.id));
  });
}
