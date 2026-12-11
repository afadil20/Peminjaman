import Link from "next/link";
import { redirect } from "next/navigation";
import { Archive, ClipboardCheck, Clock3 } from "lucide-react";
import { Empty, Pagination, Status } from "@/components/ui";
import { IkonDokumen } from "@/components/visuals";
import { WarkahAction } from "@/components/warkah-action";
import { currentUser, petugas } from "@/lib/auth";
import { NAMA_JENIS, tanggal } from "@/lib/labels";
import { listLoans } from "@/lib/loans";
import { listSchema } from "@/lib/validation";

export const metadata = { title: "Warkah" };

const tabs = [
  { status: "MENUNGGU", label: "Menunggu", icon: Clock3 },
  { status: "DISERAHKAN", label: "Sedang dipinjam", icon: Archive },
  { status: "", label: "Semua permintaan", icon: ClipboardCheck },
] as const;

export default async function Warkah({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await currentUser();
  if (!user) redirect("/masuk");
  if (!petugas(user.role)) redirect("/dashboard");
  const raw = await searchParams;
  const parsed = listSchema.safeParse({ ...raw, status: raw.status ?? "MENUNGGU" });
  const filter = parsed.success ? parsed.data : { status: "MENUNGGU" as const };
  const { data, halaman, halamanTerakhir, total } = await listLoans(user, filter);

  return <div className="space-y-6">
    <div><p className="eyebrow">Pengelolaan arsip</p><h1 className="mt-1.5 text-3xl font-bold tracking-tight">Permintaan Warkah</h1><p className="mt-2 text-sm text-muted">Proses penyerahan, penolakan, dan pengembalian dokumen pertanahan.</p></div>
    <nav aria-label="Filter permintaan" className="flex flex-wrap gap-2">
      {tabs.map(({ status, label, icon: Icon }) => <Link key={label} href={status === "MENUNGGU" ? "/warkah" : `/warkah?status=${status}`} aria-current={filter.status === status ? "page" : undefined} className={`btn ${filter.status === status ? "btn-primary" : "btn-secondary"}`}><Icon size={17} aria-hidden />{label}</Link>)}
    </nav>
    {!parsed.success && <p role="alert" className="text-sm text-red-800">Filter tidak valid. Menampilkan pengajuan yang menunggu.</p>}
    <section aria-label="Daftar permintaan" className="space-y-3">
      {!data.length && <div className="panel"><Empty title="Belum ada permintaan pada daftar ini" text="Pengajuan baru muncul pada tab Menunggu." /></div>}
      {data.map((loan) => {
        const doc = loan.dokumen;
        return <article key={loan.id} className="panel p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3"><IkonDokumen jenis={doc.jenis} /><div><p className="text-xs font-bold text-forest">{loan.noPinjam}</p><h2 className="text-base font-bold sm:text-lg">{NAMA_JENIS[doc.jenis]} {doc.nomor}</h2><p className="text-sm text-muted">{doc.desa} · {doc.tahun}</p></div></div>
            <Status status={loan.status} />
          </div>
          <dl className="mt-4 grid grid-cols-1 gap-3 rounded-xl bg-paper p-3 text-sm min-[400px]:grid-cols-2 lg:grid-cols-4">
            <div><dt className="text-xs text-muted">Peminjam</dt><dd className="mt-1 font-semibold">{loan.peminjam.nama}</dd></div>
            <div><dt className="text-xs text-muted">Diajukan (WIB)</dt><dd className="mt-1 font-semibold">{tanggal(loan.tglAjukan, true)}</dd></div>
            <div><dt className="text-xs text-muted">Lokasi arsip</dt><dd className="mt-1 font-semibold">{doc.lokasiArsip}</dd></div>
            <div><dt className="text-xs text-muted">Penanggung jawab</dt><dd className="mt-1 font-semibold">{loan.namaPenanggungJawab ?? "—"}</dd></div>
          </dl>
          <p className="mt-3 wrap-anywhere text-sm"><span className="font-semibold">Keperluan:</span> {loan.keperluan}</p>
          {loan.status === "MENUNGGU" && doc.status === "DIPINJAM" && <p className="mt-2 text-sm text-[#76520f]">Berkas sedang dipinjam. Tunggu pengembalian sebelum penyerahan.</p>}
          {loan.status !== "DITOLAK" && <div className="mt-4 border-t border-line pt-3"><WarkahAction key={`${loan.id}-${loan.status}`} id={loan.id} nomor={loan.noPinjam} nama={user.nama} status={loan.status} tersedia={doc.status === "TERSEDIA"} /></div>}
        </article>;
      })}
      {!!total && <div className="panel overflow-hidden"><Pagination page={halaman} last={halamanTerakhir} total={total} path="/warkah" params={{ status: filter.status ?? "MENUNGGU" }} /></div>}
    </section>
  </div>;
}
