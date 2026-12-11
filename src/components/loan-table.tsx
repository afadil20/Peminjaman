import type { Loan } from "@/lib/loans";
import { NAMA_JENIS, tanggal } from "@/lib/labels";
import { Empty, ReceiptLink, Status } from "@/components/ui";
import { IkonDokumen } from "@/components/visuals";

export function LoanTable({ loans, staff, active = false }: { loans: Loan[]; staff: boolean; active?: boolean }) {
  if (!loans.length) return <Empty title={active ? "Tidak ada berkas sedang dipinjam" : "Tidak ada peminjaman ditemukan"} text={active ? "Berkas yang diserahkan akan muncul di sini." : "Ajukan peminjaman atau sesuaikan filter pencarian."} />;
  return <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={active ? "Tabel peminjaman aktif" : "Tabel riwayat peminjaman"}>
    <table className="w-full min-w-[650px] border-collapse text-left text-sm">
      <thead className="table-head"><tr><th>No. peminjaman</th><th>Berkas</th>{staff && <th>Peminjam</th>}<th>{active ? "Tanggal serah" : "Tanggal ajukan"}</th><th>Status</th><th>Tanda terima</th></tr></thead>
      <tbody className="divide-y divide-line">{loans.map((loan) => <tr key={loan.id} className="hover:bg-paper/65">
        <td className="table-cell whitespace-nowrap font-semibold">{loan.noPinjam}</td>
        <td className="table-cell"><div className="flex items-center gap-2.5"><IkonDokumen jenis={loan.dokumen.jenis} /><div><p className="font-semibold">{NAMA_JENIS[loan.dokumen.jenis]} {loan.dokumen.nomor}</p><p className="text-xs text-muted">{loan.dokumen.desa} · {loan.dokumen.tahun}</p></div></div></td>
        {staff && <td className="table-cell">{loan.peminjam.nama}</td>}
        <td className="table-cell whitespace-nowrap text-muted">{tanggal(active ? loan.tglSerah : loan.tglAjukan)}</td>
        <td className="table-cell"><Status status={loan.status} /></td>
        <td className="table-cell">{(loan.status === "DISERAHKAN" || loan.status === "DIKEMBALIKAN") ? <ReceiptLink id={loan.id} /> : <span className="text-muted">—</span>}</td>
      </tr>)}</tbody>
    </table>
  </div>;
}
