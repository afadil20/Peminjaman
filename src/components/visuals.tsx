import { BookOpen, FileText, Layers3, Map, ScanLine } from "lucide-react";
import type { JenisDokumen } from "@prisma/client";

export const ikonJenis = { SU: FileText, BT: BookOpen, GU: ScanLine, PBT: Map };
const warna = { SU: "bg-[#e7f1e9] text-[#2b644a]", BT: "bg-[#f7eedf] text-[#76521c]", GU: "bg-[#e9eff6] text-[#385c7c]", PBT: "bg-[#efebf7] text-[#604883]" };

export function IkonDokumen({ jenis }: { jenis: JenisDokumen }) {
  const Icon = ikonJenis[jenis];
  return <span className={`inline-grid size-10 shrink-0 place-items-center rounded-xl ${warna[jenis]}`}><Icon size={19} strokeWidth={1.8} aria-hidden /></span>;
}

export function Brand({ light = false }: { light?: boolean }) {
  return <span className="flex items-center gap-3">
    <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${light ? "bg-[#d7ebc5] text-pine" : "bg-pine text-[#d7ebc5]"}`}><Layers3 size={22} aria-hidden /></span>
    <span className="leading-tight"><span className="block text-[17px] font-bold tracking-wide">SIPEDA</span><span className={`block text-xs ${light ? "text-[#bdcfc4]" : "text-muted"}`}>Peminjaman Warkah</span></span>
  </span>;
}

export function ArsipArt({ className }: { className: string }) {
  return <svg className={className} viewBox="0 0 590 340" fill="none" aria-hidden="true">
    <g stroke="#a8d0a8" strokeOpacity=".22" strokeWidth="1">
      <path d="m-10 160 190-94 104 45L435 36l166 61M-10 198l195-96 105 46 151-77 160 60M-10 236l198-97 106 47 152-78 156 62M-10 274l209-99 99 47 155-80 150 64M10 302l190-92 105 48 152-78 144 63m-533 77 137-70 108 47 151-77 140 63m-466 48 72-40 110 44 151-78 131 61" />
      <path d="m21 139 250 200M65 120l255 219M111 99l254 219M157 76l253 220M234 88l220 188M271 66l231 209M316 46l242 249M360 24l247 256M409 19l198 192M454 11l153 153" />
    </g>
    <g transform="translate(302 65)">
      <path d="m-13 109 128 57 130-57-130-57z" fill="#0e3328" fillOpacity=".66" />
      <path d="m-13 94 128 57 130-57-130-57z" fill="#367458" stroke="#8bb38f" />
      <path d="m-13 75 128 57 130-57-130-57z" fill="#4b8864" stroke="#a0c397" />
      <path d="M-13 55 115 0l130 55-130 57z" fill="#b0cf9d" stroke="#d8ebba" />
      <path d="m-13 55 128 57 130-57m-170-37 132 55M20 41l132 55M23 71l131-55M69 91l130-55" stroke="#547c54" strokeOpacity=".65" />
      <path d="M103 48c0-7 5-12 12-12s12 5 12 12c0 9-12 20-12 20s-12-11-12-20z" fill="#174333" stroke="#eef4d6" strokeWidth="1.5"/><circle cx="115" cy="48" r="3.5" fill="#d7ebc5" />
    </g>
  </svg>;
}
