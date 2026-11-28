import Link from "next/link";
import type { ReactNode } from "react";
import "./auth.css";
import "./auth-overrides.css";
import { BackButton } from "@/components/back-button";
import { ShoeMark } from "@/components/shoe-mark";

export function AuthPageShell({ eyebrow, title, description, children, footer }: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return <main className="sh-auth-page">
    <header className="sh-auth-topbar">
      <Link href="/" className="sh-auth-brand"><span className="sh-auth-mark"><ShoeMark size={19}/></span><span>Sikat<span>Halus</span><i>.</i></span></Link>
      <div className="sh-auth-back-actions"><BackButton className="sh-auth-previous"/><Link href="/" className="sh-auth-back">Kembali ke beranda <span>→</span></Link></div>
    </header>
    <div className="sh-auth-layout">
      <aside className="sh-auth-promo">
        <span className="sh-auth-promo-tag"><i/> PERAWATAN SEPATU, JADI MUDAH</span>
        <h2>Langkah nyaman<br/>dimulai dari sepatu<br/><span>yang terawat.</span></h2>
        <p>Temukan mitra cuci sepatu terpercaya dan perlengkapan perawatan pilihan di sekitar kamu.</p>
        <div className="sh-auth-art" aria-hidden="true"><span className="sh-auth-art-orbit"/><span className="sh-auth-art-glow"/><svg viewBox="0 0 360 235"><path d="M41 147c21 2 49-2 69-17l43-34c10-8 22-7 31 3l40 42c12 12 30 19 49 19h23c14 0 24 8 24 20s-11 20-27 20H73c-23 0-37-12-36-31l4-22Z" fill="#f9fbff" stroke="#c5d7fb" strokeWidth="3"/><path d="m147 98 11-11c10-9 23-8 33 2l47 48-25 22-62-61Z" fill="#3976ed"/><path d="M59 153c26 3 48-3 65-16l23-18 22 22-20 17c-22 18-49 26-86 23l-4-28Z" fill="#76a0f8"/><path d="m175 111 26 24m-37-11 26 23m-39-12 24 21" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round"/><path d="M44 180c46 7 82 0 111-17 28-16 40-15 68 3 18 12 41 16 76 13 10-1 18 4 18 12 0 10-10 15-26 15H72c-19 0-30-8-31-20l3-6Z" fill="#fff" stroke="#c7d4ea" strokeWidth="3"/></svg><span className="sh-auth-floating"><b>✦</b><span><strong>Fresh &amp; sanitized</strong><small>Sepatu bersih, hati tenang</small></span></span></div>
        <div className="sh-auth-benefits"><span>✓ Mitra terverifikasi</span><span>✓ Garansi layanan</span></div>
      </aside>
      <section className="sh-auth-main"><div className="sh-auth-card">
        <span className="sh-auth-eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p className="sh-auth-description">{description}</p>
        {children}
        {footer && <div className="sh-auth-footer">{footer}</div>}
      </div><p className="sh-auth-privacy">Data akun kamu disimpan dengan aman oleh SikatHalus.</p></section>
    </div>
  </main>;
}
