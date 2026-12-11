import { api, jsonBody, requireUser } from "@/lib/api";
import { createLoan, listLoans } from "@/lib/loans";
import { listSchema, requestSchema } from "@/lib/validation";

export function GET(request: Request) {
  return api(async () => {
    const user = await requireUser();
    return Response.json(await listLoans(user, listSchema.parse(Object.fromEntries(new URL(request.url).searchParams))));
  });
}

export function POST(request: Request) {
  return api(async () => {
    const user = await requireUser(["PEMINJAM"]);
    const { dokumenId, keperluan } = requestSchema.parse(await jsonBody(request));
    return Response.json(await createLoan(user, dokumenId, keperluan), { status: 201 });
  });
}
