import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { ArsipArt, Brand } from "@/components/visuals";
import { currentUser } from "@/lib/auth";

export const metadata = { title: "Masuk" };

export default async function Masuk() {
  if (await currentUser()) redirect("/dashboard");
  return <main className="min-h-dvh bg-white lg:grid lg:grid-cols-[1fr_1fr]">
    <section className="relative isolate flex min-h-52 flex-col justify-between overflow-hidden bg-[#14392f] px-6 py-7 text-white sm:px-10 lg:min-h-dvh lg:px-13 lg:py-10">
      <Brand light />
      <ArsipArt className="pointer-events-none absolute -right-32 top-[-65px] -z-10 w-[510px] opacity-85 sm:-right-12 lg:top-[12%] lg:w-[min(60vw,820px)]" />
      <div className="mt-12 max-w-lg lg:mt-auto lg:pb-15">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#c6dea9]">Arsip pertanahan</p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl lg:text-5xl lg:leading-tight">Kelola peminjaman warkah dalam satu ruang kerja.</h1>
        <p className="mt-4 hidden max-w-sm text-sm leading-relaxed text-[#d1e0d6] sm:block">Telusuri dokumen pertanahan, ajukan peminjaman, dan pantau status berkas.</p>
      </div>
      <p className="mt-6 hidden items-center gap-2 text-xs text-[#c2d6c9] lg:flex"><ShieldCheck size={16} /> Sistem internal pengelolaan arsip</p>
    </section>
    <section className="flex items-center justify-center px-6 py-10 sm:px-10">
      <div className="w-full max-w-100">
        <span className="inline-grid size-11 place-items-center rounded-xl bg-mint text-forest"><ArrowUpRight size={24} aria-hidden /></span>
        <h2 className="mt-4 text-3xl font-bold tracking-tight">Masuk ke SIPEDA</h2>
        <p className="mb-7 mt-2 text-sm text-muted">Gunakan akun yang telah diberikan oleh pengelola.</p>
        <LoginForm />
        <p className="mt-7 border-t border-line pt-4 text-xs text-muted">Tidak dapat mengakses akun? Hubungi pengelola arsip.</p>
      </div>
    </section>
  </main>;
}
