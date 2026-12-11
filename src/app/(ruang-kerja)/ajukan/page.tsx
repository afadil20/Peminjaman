import { redirect } from "next/navigation";
import { RequestForm } from "@/components/request-form";
import { currentUser } from "@/lib/auth";

export const metadata = { title: "Ajukan" };

export default async function Ajukan() {
  const user = await currentUser();
  if (!user) redirect("/masuk");
  if (user.role !== "PEMINJAM") redirect("/dashboard");
  return <div className="space-y-6"><div><p className="eyebrow">Layanan peminjaman</p><h1 className="mt-1.5 text-3xl font-bold tracking-tight">Ajukan peminjaman</h1><p className="mt-2 text-sm text-muted">Pilih jenis berkas, cari dokumen, lalu kirim pengajuan ke Petugas Warkah.</p></div><RequestForm /></div>;
}
