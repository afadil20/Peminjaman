"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Archive, ChevronRight, CircleHelp, FilePlus2, LayoutDashboard, LogOut } from "lucide-react";
import type { Role } from "@prisma/client";
import { NotificationBell } from "@/components/notification-bell";
import { Brand } from "@/components/visuals";
import { NAMA_ROLE } from "@/lib/labels";

export function Shell({ nama, role, children }: { nama: string; role: Role; children: React.ReactNode }) {
  const path = usePathname();
  const staff = role !== "PEMINJAM";
  const menu = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    staff ? { href: "/warkah", label: "Warkah", icon: Archive } : { href: "/ajukan", label: "Ajukan", icon: FilePlus2 },
  ];
  const title = menu.find(({ href }) => path === href)?.label ?? "SIPEDA";
  const initials = nama.split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join("").toUpperCase();

  return <div className="min-h-dvh lg:grid lg:grid-cols-[238px_minmax(0,1fr)]">
    <aside className="flex min-w-0 flex-col bg-[#14392f] text-white lg:sticky lg:top-0 lg:h-dvh">
      <Link href="/dashboard" className="m-4 w-fit rounded-lg lg:m-6"><Brand light /></Link>
      <nav aria-label="Navigasi utama" className="flex gap-2 px-4 pb-3 lg:mt-4 lg:block lg:space-y-1.5 lg:pb-0">
        <p className="mb-3 hidden px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[#b1c9bb] lg:block">Menu utama</p>
        {menu.map(({ href, label, icon: Icon }) => <Link key={href} href={href} aria-current={href === path ? "page" : undefined} className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold transition lg:px-3.5 ${href === path ? "bg-[#dbead8] text-pine" : "text-[#d6e5dc] hover:bg-white/10 hover:text-white"}`}><Icon size={18} aria-hidden />{label}</Link>)}
      </nav>
      <div className="mt-auto hidden px-4 pb-6 lg:block">
        <div className="rounded-xl border border-white/15 bg-white/5 p-3.5 text-[#e0e9e2]"><CircleHelp size={17} aria-hidden /><p className="mt-2 text-xs font-semibold">Butuh bantuan?</p><p className="mt-1 text-xs leading-relaxed text-[#c1d5c9]">Hubungi pengelola arsip di kantor Anda.</p></div>
        <p className="mt-4 px-1 text-[11px] text-[#b1c9bb]">SIPEDA · Arsip Pertanahan</p>
      </div>
    </aside>
    <div className="min-w-0">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex min-h-17 max-w-[1450px] flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2 sm:px-7 lg:px-9">
          <div className="flex items-center gap-2 text-sm"><span className="hidden text-muted sm:inline">Ruang kerja</span><ChevronRight size={14} className="hidden text-muted sm:inline" aria-hidden /><span className="font-semibold">{title}</span></div>
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-4">
            {role === "PETUGAS_WARKAH" && <NotificationBell />}
            <div className="flex min-w-0 items-center gap-2 border-l border-line pl-2.5 sm:pl-4"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-mint text-xs font-bold text-forest" aria-hidden>{initials}</span><div className="hidden min-w-0 leading-tight sm:block"><p className="max-w-39 truncate text-sm font-bold" title={nama}>{nama}</p><p className="text-xs text-muted">{NAMA_ROLE[role]}</p></div></div>
            <button type="button" className="grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-mint hover:text-forest" aria-label="Keluar" title="Keluar" onClick={() => void signOut({ callbackUrl: "/masuk" })}><LogOut size={18} aria-hidden /></button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1450px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9">{children}</main>
    </div>
  </div>;
}
