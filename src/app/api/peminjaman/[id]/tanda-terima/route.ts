import { renderToBuffer } from "@react-pdf/renderer";
import { api, ApiError, requireUser } from "@/lib/api";
import { getLoan } from "@/lib/loans";
import { Receipt } from "@/lib/receipt";
import { uuid } from "@/lib/validation";

export const runtime = "nodejs";

export function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return api(async () => {
    const user = await requireUser();
    const loan = await getLoan(uuid.parse((await params).id), user);
    if (loan.status !== "DISERAHKAN" && loan.status !== "DIKEMBALIKAN") throw new ApiError(409, "Tanda terima belum terbit.");
    const pdf = await renderToBuffer(Receipt({ loan }));
    return new Response(new Uint8Array(pdf), { headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="tanda-terima-${loan.noPinjam.replace(/[^\w-]/g, "_")}.pdf"`,
      "Cache-Control": "private, no-store",
    } });
  });
}
