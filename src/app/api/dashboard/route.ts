import { api, requireUser } from "@/lib/api";
import { dashboard } from "@/lib/loans";
import { filterSchema } from "@/lib/validation";

export function GET(request: Request) {
  return api(async () => {
    const user = await requireUser();
    return Response.json(await dashboard(user, filterSchema.parse(Object.fromEntries(new URL(request.url).searchParams))));
  });
}
