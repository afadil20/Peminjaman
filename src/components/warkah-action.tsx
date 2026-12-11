"use client";

import { CheckCircle2, PackageCheck, RotateCcw, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ReceiptLink } from "@/components/ui";
import { actionSchema } from "@/lib/validation";

type Action = "serahkan" | "kembalikan" | "tolak";
const button = { serahkan: "Serahkan", kembalikan: "Kembalikan", tolak: "Tolak" };

export function WarkahAction({ id, nomor, nama, tersedia, status }: { id: string; nomor: string; nama: string; tersedia: boolean; status: "MENUNGGU" | "DISERAHKAN" | "DIKEMBALIKAN" | "DITOLAK" }) {
  const [mode, setMode] = useState<Action | null>(null);
  const [value, setValue] = useState(nama);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (mode && !dialog.current?.open) dialog.current?.showModal();
    if (!mode && dialog.current?.open) dialog.current.close();
  }, [mode]);

  function open(action: Action) { setError(""); setValue(nama); setMode(action); }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!mode || busy || done) return;
    const parsed = actionSchema.safeParse(mode === "serahkan" ? { aksi: mode, namaPenanggungJawab: value } : { aksi: mode });
    if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/peminjaman/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed.data) });
      const body = await response.json();
      if (!response.ok) { setError(body.pesan); return; }
      setDone(true);
    } catch { setError("Perubahan gagal disimpan. Coba lagi."); }
    finally { setBusy(false); }
  }

  return <>
    {status === "MENUNGGU" && <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={() => open("serahkan")} disabled={!tersedia} className="btn btn-primary min-h-9 px-3 py-1.5" title={!tersedia ? "Dokumen masih dipinjam" : undefined}><PackageCheck size={16} aria-hidden /> Serahkan</button>
      <button type="button" onClick={() => open("tolak")} className="btn btn-secondary min-h-9 px-3 py-1.5 text-red-800"><XCircle size={15} aria-hidden /> Tolak</button>
    </div>}
    {(status === "DISERAHKAN" || status === "DIKEMBALIKAN") && <div className="flex flex-wrap items-center gap-3">
      {status === "DISERAHKAN" && <button type="button" onClick={() => open("kembalikan")} className="btn btn-secondary min-h-9 px-3 py-1.5"><RotateCcw size={16} aria-hidden /> Kembalikan</button>}
      <ReceiptLink id={id} />
    </div>}
    <dialog ref={dialog} onClose={() => { if (done) router.refresh(); setMode(null); setDone(false); }} onCancel={(event) => { if (busy) event.preventDefault(); }} className="panel m-auto w-[min(28rem,calc(100vw-2rem))] p-5 text-ink backdrop:bg-[#112b21]/55 sm:p-6" aria-labelledby={`judul-${id}`}>
      {mode && <form onSubmit={submit} className="space-y-4">
        <h2 id={`judul-${id}`} className="text-xl font-bold">{button[mode]} berkas</h2>
        <p className="text-sm text-muted">Peminjaman {nomor}</p>
        {!done && mode === "serahkan" && <label className="field">Nama penanggung jawab<input className="input" required minLength={2} maxLength={100} autoComplete="off" value={value} onChange={(event) => setValue(event.target.value)} /></label>}
        {!done && mode === "kembalikan" && <p className="text-sm">Pastikan berkas sudah diterima kembali. Dokumen akan tersedia untuk peminjaman berikutnya.</p>}
        {!done && mode === "tolak" && <p className="text-sm">Pengajuan ini akan ditandai ditolak.</p>}
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {done && <div role="status" className="space-y-2 rounded-lg bg-mint p-3 text-sm text-forest"><p className="flex items-center gap-2 font-semibold"><CheckCircle2 size={17} /> Perubahan berhasil disimpan.</p>{mode === "serahkan" && <ReceiptLink id={id} />}</div>}
        <div className="flex justify-end gap-2"><button className="btn btn-secondary" type="button" onClick={() => dialog.current?.close()} disabled={busy}>{done ? "Tutup" : "Batal"}</button>{!done && <button className="btn btn-primary" disabled={busy}>{busy ? "Menyimpan…" : button[mode]}</button>}</div>
      </form>}
    </dialog>
  </>;
}
