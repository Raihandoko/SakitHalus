import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SikatHalus — Rawat sepatu, dekat dari kamu",
  description: "Temukan tempat cuci sepatu dan perlengkapan perawatan sepatu.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}
