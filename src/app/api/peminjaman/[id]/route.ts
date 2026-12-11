import { api, jsonBody, requireUser } from "@/lib/api";
import { getLoan, updateLoan } from "@/lib/loans";
import { actionSchema, uuid } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export function GET(_request: Request, { params }: Context) {
  return api(async () => {
    const user = await requireUser();
    return Response.json(await getLoan(uuid.parse((await params).id), user));
  });
}

export function PATCH(request: Request, { params }: Context) {
  return api(async () => {
    const user = await requireUser(["PETUGAS_WARKAH", "ADMIN"]);
    const input = actionSchema.parse(await jsonBody(request));
    return Response.json(await updateLoan(user, uuid.parse((await params).id), input));
  });
}
