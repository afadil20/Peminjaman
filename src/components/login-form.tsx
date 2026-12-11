"use client";

import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { signIn } from "next-auth/react";
import { useState, type FormEvent } from "react";

export function LoginForm() {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const result = await signIn("credentials", { email: data.get("email"), password: data.get("password"), redirect: false });
      if (result?.ok && !result.error) { window.location.assign("/dashboard"); return; }
      const messages: Record<string, string> = {
        CredentialsSignin: "Email atau kata sandi salah.",
        SipedaDatabaseUnavailable: "Database belum bisa diakses. Hubungi pengelola jika masalah berlanjut.",
        Configuration: "Konfigurasi layanan masuk bermasalah. Hubungi pengelola.",
      };
      setError((result?.error && messages[result.error]) || "Tidak dapat masuk. Coba lagi.");
    } catch { setError("Sambungan gagal. Coba lagi."); }
    setBusy(false);
  }

  return <form onSubmit={submit} className="space-y-4">
    <label className="field">Email<span className="relative block"><Mail size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden /><input name="email" type="email" autoComplete="username" className="input pl-9" placeholder="nama@instansi.id" required maxLength={254} /></span></label>
    <label className="field">Kata sandi<span className="relative block"><LockKeyhole size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden /><input name="password" type={show ? "text" : "password"} autoComplete="current-password" placeholder="Masukkan kata sandi" className="input px-9" required maxLength={72} /><button type="button" onClick={() => setShow(!show)} className="absolute inset-y-0 right-1 grid w-8 place-items-center rounded-md text-muted" aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}>{show ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    <button disabled={busy} className="btn btn-primary mt-1 w-full">{busy ? "Memeriksa…" : "Masuk"}<ArrowRight size={17} aria-hidden /></button>
  </form>;
}
