import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAuthenticated } from "@/lib/auth/require-authenticated";
import { logout } from "../(auth)/actions";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { ProfileForm } from "./profile-form";
import "../secondary.css";
import "../site-overrides.css";
import "../extra-overrides.css";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requireAuthenticated("/account");
  const supabase = await createClient();
  const [{ data: profile }, { count: addressCount }, { data: addresses }] = await Promise.all([
    supabase.from("users").select("role,full_name,phone").eq("id", user.id).maybeSingle(),
    supabase.from("addresses").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("addresses").select("id,label,recipient_name,phone,full_address,is_default,created_at").eq("user_id", user.id).order("is_default", { ascending: false }).order("created_at", { ascending: false }).limit(5),
  ]);
  if (!profile) redirect("/login?error=profile_missing");
  const isCustomer = profile.role === "customer";
  const [{ count: serviceCount }, { count: productCount }] = isCustomer ? await Promise.all([
    supabase.from("service_orders").select("id", { count: "exact", head: true }).eq("customer_id", user.id),
    supabase.from("product_orders").select("id", { count: "exact", head: true }).eq("customer_id", user.id),
  ]) : [{ count: null }, { count: null }];
  const firstName = profile.full_name.split(" ")[0] || "Pengguna";
  const roleLabel = profile.role === "admin" ? "Admin" : profile.role === "partner" ? "Mitra" : "Customer";
  return <main className="sh-sub-page"><SiteHeader/><div className="sh-sub-content">
    <div className="sh-sub-crumb"><Link href="/">Beranda</Link> &nbsp;›&nbsp; Profil Saya</div>
    <div className="sh-account-layout">
      <aside className="sh-page-card sh-account-sidebar"><div className="sh-account-user"><span className="sh-account-avatar">{firstName.slice(0,1).toUpperCase()}</span><div><h2>{profile.full_name}</h2><p>{roleLabel} SikatHalus</p></div></div>
        <nav className="sh-account-nav" aria-label="Menu akun"><Link className="active" href="/account">◉<span>Profil Saya</span></Link>{isCustomer ? <Link href="/pesanan-saya">▤<span>Pesanan Saya</span></Link> : profile.role === "admin" ? <Link href="/admin">▦<span>Dashboard Admin</span></Link> : <Link href="/partner">▦<span>Dashboard Mitra</span></Link>}</nav>
      </aside>
      <section className="sh-account-main"><div className="sh-page-card sh-account-welcome"><div><span className="sh-sub-pill">PROFIL {roleLabel.toUpperCase()}</span><h1>Halo, {firstName}!</h1><p>Kelola informasi profil akun SikatHalus kamu di sini.</p></div><span className="sh-account-sync">● Akun aktif</span></div>
        {isCustomer && <div className="sh-account-stats"><div className="sh-page-card sh-account-stat"><small>Total Pesanan Jasa</small><strong>{serviceCount ?? 0}</strong></div><div className="sh-page-card sh-account-stat"><small>Total Pesanan Produk</small><strong>{productCount ?? 0}</strong></div><div className="sh-page-card sh-account-stat"><small>Alamat Tersimpan</small><strong>{addressCount ?? 0}</strong></div></div>}
        <ProfileForm fullName={profile.full_name} phone={profile.phone} email={user.email ?? ""} emailConfirmed={Boolean(user.email_confirmed_at)}/>
        <section className="sh-page-card sh-profile-card">
          <div className="sh-profile-head"><div><h2>Alamat tersimpan</h2><p>Alamat penerima yang pernah digunakan untuk pesanan produk.</p></div><span className="sh-sub-pill">{addressCount ?? 0} alamat</span></div>
          {addresses?.length ? <div className="grid gap-3">{addresses.map((address) => <article className="rounded-xl border border-slate-200 p-4" key={address.id}>
            <div className="flex flex-wrap items-center gap-2"><strong className="text-sm text-slate-800">{address.label}</strong>{address.is_default && <span className="rounded-full bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-700">Utama</span>}</div>
            <p className="mt-2 text-sm font-semibold text-slate-700">{address.recipient_name} · {address.phone}</p>
            <p className="mt-1 text-sm leading-6 text-slate-500">{address.full_address}</p>
          </article>)}</div> : <div className="rounded-xl border border-dashed border-slate-300 px-4 py-5 text-sm text-slate-600"><p>Belum ada alamat tersimpan. Alamat akan muncul setelah kamu mengisi pengiriman saat checkout.</p><Link className="mt-3 inline-flex font-bold text-blue-700 hover:text-blue-800" href="/toko-alat">Buka Toko Alat →</Link></div>}
        </section>
        {isCustomer && <div className="sh-page-card sh-account-next"><div><h2>Perlu melihat pesananmu?</h2><p>Lihat status terbaru pesanan jasa cuci dan produk.</p></div><Link className="sh-primary-link" href="/pesanan-saya">Buka Pesanan Saya →</Link></div>}
        <form action={logout}><button className="sh-account-logout">Keluar dari akun</button></form>
      </section>
    </div>
  </div><SiteFooter/></main>;
}
