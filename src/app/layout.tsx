import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "SIPEDA — Peminjaman Warkah", template: "%s | SIPEDA" },
  description: "Sistem peminjaman dan pengelolaan arsip dokumen pertanahan.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}
