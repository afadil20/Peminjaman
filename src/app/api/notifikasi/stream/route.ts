import { api, requireUser } from "@/lib/api";
import { getNotifications } from "@/lib/notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return api(async () => {
    const user = await requireUser(["PETUGAS_WARKAH"]);
    const initial = await getNotifications(user.id);
    const encoder = new TextEncoder();
    const started = Date.now();
    const maxAgeMs = process.env.NETLIFY === "true" ? 20_000 : 55_000;
    let stop = () => {};

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        let timer: ReturnType<typeof setTimeout>;
        let closed = false;
        let snapshot = JSON.stringify(initial);
        let lastSent = Date.now();
        stop = () => {
          if (closed) return;
          closed = true;
          clearTimeout(timer);
          request.signal.removeEventListener("abort", stop);
          try { controller.close(); } catch { /* Stream already cancelled. */ }
        };
        function send(value: string) {
          if (closed) return;
          controller.enqueue(encoder.encode(value));
          lastSent = Date.now();
        }
        async function check() {
          if (closed) return;
          if (Date.now() - started >= maxAgeMs) { stop(); return; }
          try {
            const next = JSON.stringify(await getNotifications(user.id));
            if (next !== snapshot) { snapshot = next; send(`event: notifikasi\ndata: ${snapshot}\n\n`); }
            else if (Date.now() - lastSent >= 15_000) send(": heartbeat\n\n");
          } catch (error) {
            console.error(error);
            stop();
          }
          if (!closed) timer = setTimeout(check, 2_000);
        }
        request.signal.addEventListener("abort", stop, { once: true });
        if (request.signal.aborted) { stop(); return; }
        send(`retry: 1500\nevent: notifikasi\ndata: ${snapshot}\n\n`);
        timer = setTimeout(check, 2_000);
      },
      cancel() { stop(); },
    });

    return new Response(stream, { headers: {
      "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no",
    } });
  });
}
