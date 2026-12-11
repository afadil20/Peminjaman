"use client";

import { Bell, BellOff } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { tanggal } from "@/lib/labels";
import type { getNotifications } from "@/lib/notifications";

type Snapshot = Awaited<ReturnType<typeof getNotifications>>;

export function NotificationBell() {
  const [snapshot, setSnapshot] = useState<Snapshot>({ data: [], belumDibaca: 0 });
  const [open, setOpen] = useState(false);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const lastId = useRef<string | null | undefined>(undefined);
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const source = new EventSource("/api/notifikasi/stream");
    source.addEventListener("notifikasi", (event: MessageEvent<string>) => {
      const fresh: Snapshot = JSON.parse(event.data);
      const id = fresh.data[0]?.id ?? null;
      if (lastId.current !== undefined && id !== lastId.current && pathname === "/warkah") router.refresh();
      lastId.current = id;
      setSnapshot(fresh);
      setProblem("");
    });
    source.onerror = () => { if (source.readyState === EventSource.CLOSED) setProblem("Sambungan notifikasi terputus. Muat ulang halaman."); };
    return () => source.close();
  }, [pathname, router]);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); } };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", dismiss); document.removeEventListener("keydown", escape); };
  }, [open]);

  async function markAll() {
    setBusy(true);
    try {
      const res = await fetch("/api/notifikasi", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: "{}" });
      if (!res.ok) throw new Error();
      setSnapshot(await res.json());
      setProblem("");
    } catch { setProblem("Gagal menandai notifikasi. Coba lagi."); }
    finally { setBusy(false); }
  }

  return <div ref={box} className="relative">
    <button ref={trigger} type="button" onClick={() => setOpen(!open)} className="relative grid size-10 place-items-center rounded-lg border border-line bg-white text-forest hover:bg-mint" aria-label={`Notifikasi, ${snapshot.belumDibaca} belum dibaca`} aria-controls="panel-notifikasi" aria-expanded={open}>
      <Bell size={19} aria-hidden />
      {!!snapshot.belumDibaca && <span aria-hidden className="absolute -right-1 -top-1 min-w-4 rounded-full bg-forest px-1 text-center text-[9px] font-bold leading-4 text-white ring-2 ring-white">{snapshot.belumDibaca > 99 ? "99+" : snapshot.belumDibaca}</span>}
    </button>
    {open && <section id="panel-notifikasi" aria-label="Notifikasi" className="panel fixed inset-x-4 z-30 mt-2 overflow-hidden sm:absolute sm:inset-x-auto sm:right-0 sm:w-88">
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <h2 className="font-bold">Notifikasi</h2>
        {!!snapshot.belumDibaca && <button type="button" onClick={markAll} disabled={busy} className="text-xs font-semibold text-forest hover:underline">Tandai semua dibaca</button>}
      </div>
      {problem && <p role="alert" className="border-b border-line p-3 text-sm text-red-800">{problem}</p>}
      {snapshot.data.length ? <ul className="max-h-92 divide-y divide-line overflow-y-auto">{snapshot.data.map((n) => <li key={n.id} className={`px-4 py-3 text-sm ${n.dibaca ? "" : "bg-mint/65"}`}>
        <p className="font-semibold">Pengajuan {n.peminjaman.dokumen.jenis} {n.peminjaman.dokumen.nomor}</p>
        <p className="mt-0.5 text-muted">{n.peminjaman.peminjam.nama} · {n.peminjaman.noPinjam}</p>
        <time className="mt-1 block text-xs text-muted">{tanggal(n.createdAt, true)}</time>
      </li>)}</ul> : <p className="flex items-center justify-center gap-2 p-6 text-sm text-muted"><BellOff size={16} /> Belum ada notifikasi.</p>}
    </section>}
  </div>;
}
