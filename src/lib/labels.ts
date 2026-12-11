export const JENIS = ["SU", "BT", "GU", "PBT"] as const;
export const STATUS_PINJAM = ["MENUNGGU", "DISERAHKAN", "DIKEMBALIKAN", "DITOLAK"] as const;
export const NAMA_JENIS = { SU: "Surat Ukur", BT: "Buku Tanah", GU: "Gambar Ukur", PBT: "Peta Bidang Tanah" };
export const NAMA_ROLE = { PEMINJAM: "Peminjam", PETUGAS_WARKAH: "Petugas Warkah", ADMIN: "Admin" };
export const NAMA_STATUS = {
  TERSEDIA: "Tersedia",
  DIPINJAM: "Dipinjam",
  MENUNGGU: "Menunggu",
  DISERAHKAN: "Diserahkan",
  DIKEMBALIKAN: "Dikembalikan",
  DITOLAK: "Ditolak",
};

const dateFormat = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" });
const timeFormat = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

export function tanggal(value: Date | string | null, waktu = false) {
  return value ? (waktu ? timeFormat : dateFormat).format(new Date(value)) : "—";
}
