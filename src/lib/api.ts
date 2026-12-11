import { Prisma, type Role } from "@prisma/client";
import { z } from "zod";
import { currentUser } from "@/lib/auth";

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function requireUser(roles?: Role[]) {
  const user = await currentUser();
  if (!user) throw new ApiError(401, "Silakan masuk terlebih dahulu.");
  if (roles && !roles.includes(user.role)) throw new ApiError(403, "Anda tidak memiliki akses.");
  return user;
}

export async function jsonBody(request: Request) {
  const origin = request.headers.get("origin");
  const configuredUrl = process.env.NEXTAUTH_URL ?? request.url;
  if (origin && origin !== new URL(configuredUrl).origin) throw new ApiError(403, "Asal permintaan tidak diizinkan.");
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    throw new ApiError(415, "Isi permintaan harus berupa JSON.");
  }
  try { return await request.json(); }
  catch { throw new ApiError(400, "Format JSON tidak valid."); }
}

export function api(run: () => Promise<Response>) {
  return run().catch((error: unknown) => {
    if (error instanceof ApiError) return Response.json({ pesan: error.message }, { status: error.status });
    if (error instanceof z.ZodError) return Response.json({ pesan: error.issues[0]?.message, kesalahan: error.issues }, { status: 400 });
    if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2034"].includes(error.code)) {
      return Response.json({ pesan: "Permintaan berbenturan dengan perubahan lain. Muat ulang dan coba lagi." }, { status: 409 });
    }
    console.error(error);
    return Response.json({ pesan: "Terjadi kesalahan pada server." }, { status: 500 });
  });
}
