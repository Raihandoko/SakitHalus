import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { SiteHeaderLinks } from "./site-header-links";
import type { AppRole } from "@/lib/auth/roles";
import { BackButton } from "./back-button";
import { ShoeMark } from "./shoe-mark";

export type UserInfo = { email: string; fullName: string; role: AppRole };

const links = [
  { href: "/", label: "Beranda" },
  { href: "/jasa-cuci", label: "Jasa Cuci" },
  { href: "/toko-alat", label: "Toko Alat" },
  { href: "/cara-kerja", label: "Cara Kerja" },
];

export async function SiteHeader({ active = "", showBack = true }: { active?: string; showBack?: boolean }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = user
    ? await supabase.from("users").select("role,full_name").eq("id", user.id).maybeSingle()
    : { data: null };
  const userInfo = user && profile ? { email: user.email ?? "", fullName: profile.full_name, role: profile.role as AppRole } : null;
  return <>
    <header className="sh-sub-header">
      <div className="sh-sub-header-inner">
        <Link href="/" className="sh-sub-brand"><span><ShoeMark size={17}/></span> Sikat<span>Halus</span><i>.</i></Link>
        <nav aria-label="Navigasi utama">{links.map((link) => <Link key={link.href} className={active === link.href ? "active" : ""} href={link.href}>{link.label}</Link>)}</nav>
        <SiteHeaderLinks userInfo={userInfo} />
      </div>
      <nav className="sh-sub-mobile-nav" aria-label="Navigasi cepat"><Link href="/">Beranda</Link><Link href="/jasa-cuci">Jasa</Link><Link href="/toko-alat">Toko</Link><Link href="/pesanan-saya">Pesanan</Link></nav>
    </header>
    {showBack && <div className="sh-global-back-row"><div><BackButton className="sh-global-back" /></div></div>}
  </>;
}

export function SiteFooter() {
  return <footer className="sh-sub-footer"><div><Link href="/" className="sh-sub-brand"><span><ShoeMark size={15}/></span> Sikat<span>Halus</span><i>.</i></Link><small>Rawat sepatu lebih mudah.</small></div><p>© 2026 SikatHalus · Perawatan sepatu untuk semua langkah.</p></footer>;
}
