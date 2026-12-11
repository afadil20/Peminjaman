import Link from "next/link";
import { ChevronLeft, ChevronRight, Download, Inbox } from "lucide-react";
import { NAMA_STATUS } from "@/lib/labels";

const pill = {
  TERSEDIA: "bg-[#e7f1e9] text-[#24583c]", DIPINJAM: "bg-[#f8eedc] text-[#76520f]",
  MENUNGGU: "bg-[#f8eedc] text-[#76520f]", DISERAHKAN: "bg-[#e8eff8] text-[#315b80]",
  DIKEMBALIKAN: "bg-[#e7f1e9] text-[#24583c]", DITOLAK: "bg-[#f9e8e5] text-[#8d382e]",
};

export function Status({ status }: { status: keyof typeof pill }) {
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${pill[status]}`}><span aria-hidden className="size-1.5 rounded-full bg-current" />{NAMA_STATUS[status]}</span>;
}

export function Empty({ title, text }: { title: string; text: string }) {
  return <div className="px-5 py-10 text-center"><span className="mx-auto grid size-11 place-items-center rounded-xl bg-mint text-forest"><Inbox size={21} aria-hidden /></span><p className="mt-3 font-semibold">{title}</p><p className="mt-1 text-sm text-muted">{text}</p></div>;
}

export function ReceiptLink({ id }: { id: string }) {
  return <a href={`/api/peminjaman/${id}/tanda-terima`} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md text-sm font-semibold text-forest hover:underline" aria-label="Unduh tanda terima PDF"><Download size={15} aria-hidden /> PDF</a>;
}

export function Pagination({ page, last, total, path, params }: { page: number; last: number; total: number; path: string; params: Record<string, string> }) {
  if (!total) return null;
  const href = (n: number) => `${path}?${new URLSearchParams({ ...params, halaman: String(n) })}${path === "/dashboard" ? "#riwayat" : ""}`;
  return <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3 text-sm text-muted">
    <span>{total} peminjaman · Halaman {page} dari {last}</span>
    {last > 1 && <nav aria-label="Halaman daftar" className="flex gap-2">
      {page > 1 && <Link className="btn btn-secondary min-h-8 px-2.5 py-1" aria-label="Halaman sebelumnya" href={href(page - 1)}><ChevronLeft size={17} /></Link>}
      {page < last && <Link className="btn btn-secondary min-h-8 px-2.5 py-1" aria-label="Halaman berikutnya" href={href(page + 1)}><ChevronRight size={17} /></Link>}
    </nav>}
  </div>;
}
