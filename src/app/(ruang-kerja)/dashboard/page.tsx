import Link from "next/link";
import { redirect } from "next/navigation";
import { Archive, ArrowRight, CalendarDays, ClipboardList, FilePlus2, ListFilter } from "lucide-react";
import { LoanTable } from "@/components/loan-table";
import { Pagination } from "@/components/ui";
import { ArsipArt, IkonDokumen } from "@/components/visuals";
import { currentUser, petugas } from "@/lib/auth";
import { JENIS, NAMA_JENIS, NAMA_STATUS, STATUS_PINJAM } from "@/lib/labels";
import { dashboard } from "@/lib/loans";
import { filterSchema } from "@/lib/validation";

export const metadata = { title: "Dashboard" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await currentUser();
  if (!user) redirect("/masuk");
  const staff = petugas(user.role);
  const raw = await searchParams;
  const parsed = filterSchema.safeParse(raw);
  const filter = parsed.success ? parsed.data : {};
  const { ringkasan, aktif, totalAktif, riwayat } = await dashboard(user, filter);
  const links = Object.fromEntries(Object.entries({ jenis: filter.jenis, desa: filter.desa, dari: filter.dari, sampai: filter.sampai, status: filter.status }).filter((entry): entry is [string, string] => Boolean(entry[1])));
  const { data, halaman, halamanTerakhir, total } = riwayat;

  return <div className="space-y-7 sm:space-y-8">
    <section className="relative isolate overflow-hidden rounded-2xl bg-[#184435] px-5 py-7 text-white sm:px-8 sm:py-9">
      <ArsipArt className="pointer-events-none absolute -right-28 top-[-46px] -z-10 w-[520px] opacity-40 md:-right-6 md:opacity-90 lg:w-[590px]" />
      <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#102e25]/50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#d9ecc1]"><span className="size-1.5 rounded-full bg-[#c6e6a1]" /> Ruang kerja arsip</p>
      <h1 className="max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">Selamat datang, {user.nama.split(/\s+/)[0]}.</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[#e3eee5]">Pantau ketersediaan dokumen dan kelola peminjaman warkah pertanahan.</p>
      <Link href={staff ? "/warkah" : "/ajukan"} className="btn mt-5 bg-[#dceccf] text-pine hover:bg-white">{staff ? <Archive size={17} aria-hidden /> : <FilePlus2 size={17} aria-hidden />}{staff ? "Kelola Warkah" : "Ajukan Peminjaman"}<ArrowRight size={16} aria-hidden /></Link>
    </section>

    <section aria-labelledby="koleksi-title">
      <p className="eyebrow">Inventaris</p><h2 id="koleksi-title" className="mt-1 text-xl font-bold tracking-tight">Ringkasan dokumen</h2>
      <p className="mt-1 text-sm text-muted">Ketersediaan seluruh koleksi menurut jenis berkas.</p>
      <div className="mt-4 grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 xl:grid-cols-4">
        {ringkasan.map((row) => <article key={row.jenis} className="panel p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-2"><IkonDokumen jenis={row.jenis} /><span className="rounded-md bg-paper px-2 py-1 text-xs font-bold text-muted">{row.jenis}</span></div>
          <h3 className="mt-3 text-sm font-semibold">{NAMA_JENIS[row.jenis]}</h3><p className="mt-0.5 text-2xl font-bold tabular-nums tracking-tight">{row.total} <span className="text-xs font-normal text-muted">dokumen</span></p>
          <p className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-line pt-3 text-xs text-muted"><span className="font-semibold text-forest">{row.tersedia} tersedia</span><span>{row.dipinjam} dipinjam</span></p>
        </article>)}
      </div>
    </section>

    <section aria-labelledby="aktif-title" className="panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
        <div className="flex items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-mint text-forest"><Archive size={18} aria-hidden /></span><div><h2 id="aktif-title" className="font-bold">Sedang dipinjam</h2><p className="text-xs text-muted">{totalAktif ? `${Math.min(totalAktif, 5)} dari ${totalAktif} peminjaman aktif · terbaru` : "Belum ada peminjaman aktif"}</p></div></div>
        {!!totalAktif && <Link href="/dashboard?status=DISERAHKAN#riwayat" className="btn btn-quiet min-h-8 px-2 py-1">Lihat semua <ArrowRight size={15} aria-hidden /></Link>}
      </div>
      <LoanTable loans={aktif} staff={staff} active />
    </section>

    <section id="riwayat" aria-labelledby="riwayat-title" className="panel scroll-mt-5 overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-4 sm:px-5"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-mint text-forest"><ClipboardList size={18} aria-hidden /></span><div><h2 id="riwayat-title" className="font-bold">Riwayat peminjaman</h2><p className="text-xs text-muted">Filter menurut jenis, desa, status, atau tanggal pengajuan.</p></div></div>
      <form action="/dashboard#riwayat" className="grid gap-3 border-t border-line bg-[#fafbf9] px-4 py-4 sm:grid-cols-2 sm:px-5 lg:grid-cols-3 2xl:grid-cols-6">
        <label className="field">Jenis berkas<select name="jenis" className="input" defaultValue={typeof raw.jenis === "string" ? raw.jenis : ""}><option value="">Semua jenis</option>{JENIS.map((jenis) => <option key={jenis} value={jenis}>{NAMA_JENIS[jenis]}</option>)}</select></label>
        <label className="field">Desa / kelurahan<input name="desa" maxLength={100} defaultValue={typeof raw.desa === "string" ? raw.desa : ""} className="input" placeholder="Cari desa" /></label>
        <label className="field">Status<select name="status" className="input" defaultValue={typeof raw.status === "string" ? raw.status : ""}><option value="">Semua status</option>{STATUS_PINJAM.map((status) => <option key={status} value={status}>{NAMA_STATUS[status]}</option>)}</select></label>
        <label className="field"><span className="flex items-center gap-1.5"><CalendarDays size={14} aria-hidden /> Dari tanggal</span><input name="dari" type="date" className="input" defaultValue={typeof raw.dari === "string" ? raw.dari : ""} /></label>
        <label className="field">Sampai tanggal<input name="sampai" type="date" className="input" defaultValue={typeof raw.sampai === "string" ? raw.sampai : ""} /></label>
        <div className="flex items-end gap-2"><button className="btn btn-primary"><ListFilter size={16} aria-hidden /> Filter</button><Link href="/dashboard#riwayat" className="btn btn-quiet px-2">Reset</Link></div>
        {!parsed.success && <p role="alert" className="text-sm text-red-800 sm:col-span-full">{parsed.error.issues[0]?.message} Daftar ditampilkan tanpa filter.</p>}
      </form>
      <LoanTable loans={data} staff={staff} />
      <Pagination page={halaman} last={halamanTerakhir} total={total} path="/dashboard" params={links} />
    </section>
  </div>;
}
