import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/require-role";
import { logout } from "../(auth)/actions";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import "../secondary.css";
import "../site-overrides.css";
import "../extra-overrides.css";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const { user, profile } = await requireRole("customer");
  const supabase = await createClient();
  const [{ count: serviceCount }, { count: productCount }, { count: addressCount }] = await Promise.all([
    supabase.from("service_orders").select("id", { count: "exact", head: true }).eq("customer_id", user.id),
    supabase.from("product_orders").select("id", { count: "exact", head: true }).eq("customer_id", user.id),
    supabase.from("addresses").select("id", { count: "exact", head: true }).eq("user_id", user.id),
  ]);
  const firstName = profile.full_name.split(" ")[0] || "Pengguna";
  return <main className="sh-sub-page"><SiteHeader/><div className="sh-sub-content">
    <div className="sh-sub-crumb"><Link href="/">Beranda</Link> &nbsp;›&nbsp; Pengaturan Akun</div>
    <div className="sh-account-layout">
      <aside className="sh-page-card sh-account-sidebar"><div className="sh-account-user"><span className="sh-account-avatar">{firstName.slice(0,1).toUpperCase()}</span><div><h2>{profile.full_name}</h2><p>Customer SikatHalus</p></div></div>
        <nav className="sh-account-nav" aria-label="Menu akun"><Link className="active" href="/account">◉<span>Profil Saya</span></Link><Link href="/pesanan-saya">▤<span>Pesanan Saya</span></Link><a href="#favorites">♡<span>Daftar Favorit</span></a><a href="#addresses">⌖<span>Alamat Tersimpan</span></a><a href="#settings">⚙<span>Pengaturan Akun</span></a><a href="#help">? <span>Pusat Bantuan</span></a></nav>
      </aside>
      <section className="sh-account-main"><div className="sh-page-card sh-account-welcome"><div><span className="sh-sub-pill">AKUN CUSTOMER</span><h1>Halo, {firstName}!</h1><p>Kelola profil, alamat, dan pantau pesananmu dari sini.</p></div><span className="sh-account-sync">● Akun aktif</span></div>
        <div className="sh-account-stats"><div className="sh-page-card sh-account-stat"><small>Total Pesanan Jasa</small><strong>{serviceCount ?? 0}</strong></div><div className="sh-page-card sh-account-stat"><small>Total Pesanan Produk</small><strong>{productCount ?? 0}</strong></div><div className="sh-page-card sh-account-stat"><small>Alamat Tersimpan</small><strong>{addressCount ?? 0}</strong></div></div>
        <section className="sh-page-card sh-profile-card"><div className="sh-profile-head"><div><h2>Biodata Diri</h2><p>Informasi akun yang digunakan untuk pesanan dan notifikasi.</p></div><span className="sh-sub-pill">Tersimpan aman</span></div><div className="sh-profile-fields"><label>Nama Lengkap<input value={profile.full_name} readOnly/></label><label>Alamat Email<input value={user.email ?? ""} readOnly/></label><label>Nomor Handphone<input value={profile.phone ?? "Belum ditambahkan"} readOnly/></label><label>Status Akun<input value="Terverifikasi" readOnly/></label></div></section>
        <div className="sh-page-card sh-account-next"><div><h2>Perlu melihat pesananmu?</h2><p>Lihat status terbaru pesanan jasa cuci dan produk.</p></div><Link className="sh-primary-link" href="/pesanan-saya">Buka Pesanan Saya →</Link></div>
        <form action={logout}><button className="sh-account-logout">Keluar dari akun</button></form>
      </section>
    </div>
  </div><SiteFooter/></main>;
}
