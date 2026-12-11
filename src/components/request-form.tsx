"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, FileSearch, Info, Search, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { Dokumen, JenisDokumen } from "@prisma/client";
import { IkonDokumen } from "@/components/visuals";
import { Status } from "@/components/ui";
import { JENIS, NAMA_JENIS } from "@/lib/labels";
import { requestSchema, searchSchema } from "@/lib/validation";

export function RequestForm() {
  const [jenis, setJenis] = useState<JenisDokumen>("SU");
  const [criteria, setCriteria] = useState({ desa: "", nomor: "", tahun: "" });
  const [keperluan, setKeperluan] = useState("");
  const [docs, setDocs] = useState<Dokumen[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState<"search" | "submit" | null>(null);

  function resetResults() { setDocs(null); setSelected(null); setNotice(""); setSuccess(""); }

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    resetResults();
    const valid = searchSchema.safeParse({ jenis, ...criteria });
    if (!valid.success) { setNotice(valid.error.issues[0].message); return; }
    setBusy("search");
    try {
      const response = await fetch(`/api/dokumen?${new URLSearchParams({ jenis, desa: valid.data.desa, nomor: valid.data.nomor, tahun: String(valid.data.tahun) })}`);
      const body = await response.json();
      if (!response.ok) { setNotice(body.pesan); return; }
      const results: Dokumen[] = body.data;
      setDocs(results);
      setSelected(results.find(({ status }) => status === "TERSEDIA")?.id ?? null);
    } catch { setNotice("Pencarian gagal. Coba lagi."); }
    finally { setBusy(null); }
  }

  async function submit() {
    setNotice("");
    if (!selected) return;
    const valid = requestSchema.safeParse({ dokumenId: selected, keperluan });
    if (!valid.success) { setNotice(valid.error.issues[0].message); return; }
    setBusy("submit");
    try {
      const response = await fetch("/api/peminjaman", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(valid.data) });
      const body = await response.json();
      if (!response.ok) {
        setNotice(body.pesan);
        if (body.pesan === "Dokumen sedang dipinjam.") {
          setDocs((rows) => rows?.map((doc) => doc.id === selected ? { ...doc, status: "DIPINJAM" } : doc) ?? null);
          setSelected(null);
        }
        return;
      }
      setSuccess(body.noPinjam);
      setSelected(null);
      setDocs(null);
      setKeperluan("");
    } catch { setNotice("Pengajuan gagal. Coba lagi."); }
    finally { setBusy(null); }
  }

  return <div className="space-y-6">
    <fieldset disabled={!!busy}><legend className="mb-3 text-sm font-bold">1. Pilih jenis dokumen</legend>
      <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 xl:grid-cols-4">
        {JENIS.map((item) => <label key={item} className={`panel relative flex cursor-pointer items-center gap-3 p-4 transition hover:border-forest has-focus-visible:ring-2 has-focus-visible:ring-forest ${jenis === item ? "border-forest bg-mint!" : ""}`}>
          <input type="radio" checked={jenis === item} name="jenis" value={item} className="absolute inset-0 z-10 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed" onChange={() => { setJenis(item); resetResults(); }} />
          <IkonDokumen jenis={item} /><span className="min-w-0"><span className="block text-xs font-bold text-forest">{item}</span><span className="block text-sm font-semibold">{NAMA_JENIS[item]}</span></span>
          {jenis === item && <CheckCircle2 size={16} className="ml-auto shrink-0 text-forest" aria-hidden />}
        </label>)}
      </div>
    </fieldset>

    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_285px]">
      <section className="panel p-4 sm:p-6" aria-labelledby="cari-title">
        <h2 id="cari-title" className="text-lg font-bold">2. Cari dokumen</h2>
        <p className="mt-1 text-sm text-muted">Masukkan data sesuai catatan arsip. Pertahankan angka nol di depan nomor.</p>
        <form onSubmit={search} className="mt-4">
          <fieldset disabled={!!busy} className="grid gap-3 sm:grid-cols-3">
            <label className="field">Desa / kelurahan<input required minLength={2} maxLength={100} className="input" placeholder="Contoh: Sukamaju" value={criteria.desa} onChange={(e) => { setCriteria({ ...criteria, desa: e.target.value }); resetResults(); }} /></label>
            <label className="field">Nomor dokumen<input required maxLength={40} className="input" placeholder="Contoh: 00012" value={criteria.nomor} onChange={(e) => { setCriteria({ ...criteria, nomor: e.target.value }); resetResults(); }} /></label>
            <label className="field">Tahun<input required inputMode="numeric" maxLength={4} className="input" placeholder="Contoh: 2022" value={criteria.tahun} onChange={(e) => { setCriteria({ ...criteria, tahun: e.target.value }); resetResults(); }} /></label>
            <div className="sm:col-span-3"><button className="btn btn-secondary"><Search size={17} aria-hidden />{busy === "search" ? "Mencari…" : "Cari dokumen"}</button></div>
          </fieldset>
        </form>
        {docs && <div aria-live="polite" className="mt-5 border-t border-line pt-4">
          <p className="mb-2 text-sm font-bold">Hasil pencarian</p>
          {!docs.length ? <p className="flex items-center gap-2 rounded-lg bg-paper p-3 text-sm text-muted"><FileSearch size={18} aria-hidden /> Dokumen tidak ditemukan. Periksa data pencarian.</p> : <fieldset disabled={!!busy} className="space-y-2">{docs.map((doc) => <label key={doc.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line p-3 has-checked:border-forest has-checked:bg-mint/50">
            <span className="flex items-center gap-2.5"><input type="radio" name="dokumen" value={doc.id} checked={doc.id === selected} disabled={doc.status !== "TERSEDIA"} onChange={() => setSelected(doc.id)} className="size-4 accent-forest" /><span><span className="block text-sm font-semibold">{doc.jenis} {doc.nomor} · {doc.tahun}</span><span className="block text-xs text-muted">{doc.desa} · {doc.lokasiArsip}</span></span></span><Status status={doc.status} />
          </label>)}</fieldset>}
        </div>}

        <div className="mt-5 border-t border-line pt-4">
          <h2 className="text-lg font-bold">3. Isi keperluan</h2>
          <label className="field mt-3">Keperluan peminjaman<textarea value={keperluan} onChange={(event) => setKeperluan(event.target.value)} disabled={!!busy} rows={3} maxLength={500} className="input resize-y" placeholder="Tulis tujuan peminjaman dokumen" /></label>
          <p className="mt-1 text-right text-xs text-muted">{keperluan.length}/500 karakter</p>
          {notice && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-800">{notice}</p>}
          {success && <div role="status" className="mt-3 rounded-lg bg-mint p-3 text-sm text-forest"><p className="font-semibold">Pengajuan {success} berhasil dikirim.</p><Link href="/dashboard#riwayat" className="mt-1 inline-flex items-center gap-1.5 font-semibold hover:underline">Lihat riwayat <ArrowRight size={14} aria-hidden /></Link></div>}
          <button type="button" onClick={submit} disabled={!!busy || !selected || keperluan.trim().length < 5} className="btn btn-primary mt-4"><Send size={16} aria-hidden /> {busy === "submit" ? "Mengajukan…" : "Ajukan"}</button>
        </div>
      </section>
      <aside className="panel p-4 text-sm sm:p-5"><div className="flex items-center gap-2 text-forest"><Info size={18} aria-hidden /><h2 className="font-bold">Panduan singkat</h2></div><ol className="mt-3 list-decimal space-y-2 pl-4 leading-relaxed text-muted"><li>Hanya dokumen berstatus tersedia yang bisa diajukan.</li><li>Petugas Warkah memproses permintaan dan menyerahkan berkas.</li><li>Tanda terima PDF tersedia di riwayat setelah penyerahan.</li></ol></aside>
    </div>
  </div>;
}
