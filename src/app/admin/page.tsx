import Link from "next/link";
import Image from "next/image";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { logout } from "../(auth)/actions";
import { createProductCategory, reviewPartner, saveProduct, updateProductOrder, updateServiceOrder } from "./actions";
import "../secondary.css";
import "../site-overrides.css";
import "../extra-overrides.css";

export const dynamic = "force-dynamic";

const money = (value: number) => `Rp${Number(value ?? 0).toLocaleString("id-ID")}`;
const date = (value: string) => new Date(value).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
const serviceStatusLabels: Record<string, string> = {
  awaiting_confirmation: "Menunggu konfirmasi", accepted: "Diterima", washing: "Sedang dicuci",
  finished: "Selesai dicuci", ready_for_pickup: "Siap diambil", delivered: "Tuntas", cancelled: "Dibatalkan",
};
const productStatusLabels: Record<string, string> = {
  pending_payment: "Menunggu pembayaran", paid: "Dibayar", packing: "Dikemas", shipped: "Dikirim",
  completed: "Selesai", cancelled: "Dibatalkan",
};

const inputClass = "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500";
const buttonClass = "rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700";

export default async function AdminPage() {
  const { profile } = await requireRole("admin");
  const supabase = await createClient();
  const [{ data: partners }, { data: products }, { data: categories }, { data: productOrders }, { data: serviceOrders }] = await Promise.all([
    supabase.from("partners").select("id,user_id,business_name,full_address,phone,status,created_at,users(full_name)").order("created_at", { ascending: false }).limit(100),
    supabase.from("products").select("id,category_id,name,description,price,stock,weight_grams,photo_url,is_active").order("created_at", { ascending: false }).limit(100),
    supabase.from("product_categories").select("id,name").order("name"),
    supabase.from("product_orders").select("id,customer_id,address_id,status,total_amount,shipping_cost,shipping_confirmed,tracking_number,created_at,product_order_items(product_name,quantity),addresses(recipient_name,full_address,phone)").order("created_at", { ascending: false }).limit(50),
    supabase.from("service_orders").select("id,customer_id,partner_id,status,total_amount,method,payment_method,created_at,partners(business_name),service_order_items(service_name,pair_count)").order("created_at", { ascending: false }).limit(50),
  ]);
  const pendingPartners = (partners ?? []).filter((partner) => partner.status === "pending");
  const productList = products ?? [];
  const productCategoryList = categories ?? [];
  const productOrderList = productOrders ?? [];
  const serviceOrderList = serviceOrders ?? [];
  const partnerName = (value: unknown) => Array.isArray(value) ? (value[0] as { business_name?: string } | undefined)?.business_name : (value as { business_name?: string } | null)?.business_name;
  const recipientAddress = (value: unknown) => Array.isArray(value) ? (value[0] as { recipient_name?: string; full_address?: string; phone?: string } | undefined) : (value as { recipient_name?: string; full_address?: string; phone?: string } | null);
  const orderItems = (value: unknown) => Array.isArray(value) ? value as Array<{ product_name?: string; service_name?: string; quantity?: number; pair_count?: number }> : [];

  return <main className="sh-sub-page"><SiteHeader/><div className="sh-sub-content">
    <div className="sh-sub-crumb"><Link href="/">Beranda</Link> &nbsp;›&nbsp; Dashboard Admin</div>
    <div className="sh-sub-hero"><div><span className="sh-sub-pill">PANEL PENGELOLAAN</span><h1>Dashboard Admin</h1><p>Halo, {profile.full_name}. Kelola mitra, katalog, dan pesanan SikatHalus.</p></div><form action={logout}><button className="sh-sort-select" type="submit">Keluar</button></form></div>

    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {[{ label: "Mitra menunggu", count: pendingPartners.length }, { label: "Produk", count: productList.length }, { label: "Pesanan toko", count: productOrderList.length }, { label: "Pesanan jasa", count: serviceOrderList.length }].map((stat) => <div className="sh-page-card p-4" key={stat.label}><small className="text-xs text-slate-500">{stat.label}</small><strong className="mt-1 block text-2xl font-black text-blue-700">{stat.count}</strong></div>)}
    </div>

    <section id="mitra" className="mt-8 scroll-mt-6"><div className="mb-3"><h2 className="text-xl font-black">Verifikasi mitra</h2><p className="mt-1 text-sm text-slate-500">Permohonan baru perlu diperiksa sebelum usaha tampil sebagai mitra terverifikasi.</p></div>
      {pendingPartners.length === 0 ? <div className="sh-page-card p-5 text-sm text-slate-500">Tidak ada permohonan mitra yang menunggu.</div> : <div className="grid gap-3">{pendingPartners.map((partner) => {
        const owner = Array.isArray(partner.users) ? partner.users[0] : partner.users;
        return <article className="sh-page-card p-5" key={partner.id}><div className="flex flex-wrap items-start justify-between gap-4"><div><h3 className="font-extrabold text-slate-900">{partner.business_name}</h3><p className="mt-1 text-sm text-slate-600">{partner.full_address}</p><p className="mt-1 text-xs text-slate-500">{owner?.full_name ?? "Pemilik"} · {partner.phone} · Diajukan {date(partner.created_at)}</p></div><div className="flex gap-2"><form action={reviewPartner}><input type="hidden" name="partnerId" value={partner.id}/><input type="hidden" name="status" value="verified"/><button className={buttonClass}>Verifikasi</button></form><form action={reviewPartner}><input type="hidden" name="partnerId" value={partner.id}/><input type="hidden" name="status" value="rejected"/><button className="rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-bold text-rose-700">Tolak</button></form></div></div></article>;
      })}</div>}
    </section>

    <section id="produk" className="mt-10 scroll-mt-6"><div className="mb-3"><h2 className="text-xl font-black">Kelola produk</h2><p className="mt-1 text-sm text-slate-500">Setiap kartu mewakili satu produk. Periksa foto dan nama sebelum mengubah detail, lalu simpan perubahan.</p></div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid content-start gap-4">{productList.length === 0 && <div className="sh-page-card p-5 text-sm text-slate-500">Belum ada produk. Tambahkan produk pertama dari formulir ini.</div>}{productList.map((product) => <form action={saveProduct} className="sh-page-card grid gap-4 p-4 sm:p-5" key={product.id}>
          <input type="hidden" name="id" value={product.id}/><div className="flex min-w-0 items-center gap-4 rounded-xl border border-slate-100 bg-slate-50 p-3"><div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-lg border border-slate-200 bg-white">{product.photo_url ? <Image src={product.photo_url} width={80} height={80} unoptimized alt={`Preview ${product.name}`} className="h-full w-full object-cover"/> : <span className="text-2xl" aria-hidden="true">🧴</span>}</div><div className="min-w-0"><span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Sedang dikelola</span><h3 className="mt-1 truncate text-base font-extrabold text-slate-900" title={product.name}>{product.name}</h3><span className={`mt-1 inline-flex rounded-full px-2 py-1 text-[10px] font-bold ${product.is_active ? "bg-emerald-50 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>{product.is_active ? "Tampil di toko" : "Diarsipkan"}</span></div></div><div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-bold text-slate-600">Nama produk<input className={inputClass} name="name" defaultValue={product.name} required minLength={2} maxLength={160}/></label>
          <label className="text-xs font-bold text-slate-600">Kategori<select className={inputClass} name="category_id" defaultValue={product.category_id ?? ""}><option value="">Tanpa kategori</option>{productCategoryList.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
          <label className="text-xs font-bold text-slate-600">Harga (Rp)<input className={inputClass} name="price" type="number" min="0" defaultValue={product.price} required/></label>
          <label className="text-xs font-bold text-slate-600">Stok<input className={inputClass} name="stock" type="number" min="0" defaultValue={product.stock} required/></label>
          <label className="text-xs font-bold text-slate-600">Berat (gram)<input className={inputClass} name="weight_grams" type="number" min="0" defaultValue={product.weight_grams} required/></label>
          <label className="text-xs font-bold text-slate-600">URL foto<input className={inputClass} name="photo_url" type="url" defaultValue={product.photo_url ?? ""} placeholder="https://..."/></label>
          <label className="text-xs font-bold text-slate-600 sm:col-span-2">Deskripsi<textarea className={inputClass} name="description" rows={2} defaultValue={product.description ?? ""}/></label></div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3"><label className="flex items-center gap-2 text-sm font-semibold text-slate-600"><input type="checkbox" name="is_active" defaultChecked={product.is_active}/> Tampilkan di toko</label><button className={buttonClass}>Simpan perubahan</button></div>
        </form>)}</div>
        <div className="grid content-start gap-4"><form action={saveProduct} className="sh-page-card grid gap-3 p-5"><h3 className="font-extrabold">Tambah produk</h3><label className="text-xs font-bold text-slate-600">Nama<input className={inputClass} name="name" required minLength={2} maxLength={160}/></label><label className="text-xs font-bold text-slate-600">Kategori<select className={inputClass} name="category_id"><option value="">Tanpa kategori</option>{productCategoryList.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label><label className="text-xs font-bold text-slate-600">Harga<input className={inputClass} name="price" type="number" min="0" required/></label><label className="text-xs font-bold text-slate-600">Stok<input className={inputClass} name="stock" type="number" min="0" defaultValue="0" required/></label><label className="text-xs font-bold text-slate-600">Berat (gram)<input className={inputClass} name="weight_grams" type="number" min="0" defaultValue="0"/></label><label className="text-xs font-bold text-slate-600">URL foto<input className={inputClass} name="photo_url" type="url" placeholder="https://..."/></label><label className="text-xs font-bold text-slate-600">Deskripsi<textarea className={inputClass} name="description" rows={3}/></label><label className="flex items-center gap-2 text-sm font-semibold text-slate-600"><input type="checkbox" name="is_active"/> Langsung tampilkan</label><button className={buttonClass}>Tambah produk</button></form>
          <form action={createProductCategory} className="sh-page-card grid gap-3 p-5"><h3 className="font-extrabold">Tambah kategori</h3><label className="text-xs font-bold text-slate-600">Nama kategori<input className={inputClass} name="name" required minLength={2} maxLength={80}/></label><button className="rounded-xl border border-blue-200 px-4 py-2.5 text-sm font-bold text-blue-700">Simpan kategori</button></form></div>
      </div>
    </section>

    <section id="pesanan-toko" className="mt-10 scroll-mt-6"><div className="mb-3"><h2 className="text-xl font-black">Pesanan toko</h2><p className="mt-1 text-sm text-slate-500">Perbarui ongkir, status pemrosesan, dan nomor resi.</p></div>
      {productOrderList.length === 0 ? <div className="sh-page-card p-5 text-sm text-slate-500">Belum ada pesanan produk.</div> : <div className="grid gap-3">{productOrderList.map((order) => {
        const address = recipientAddress(order.addresses);
        const items = orderItems(order.product_order_items);
        return <form action={updateProductOrder} className="sh-page-card grid gap-4 p-5 lg:grid-cols-[1fr_1fr]" key={order.id}><input type="hidden" name="orderId" value={order.id}/><div><div className="flex flex-wrap justify-between gap-2"><b>#{order.id.slice(0, 8).toUpperCase()}</b><span className="text-xs text-slate-500">{date(order.created_at)} · Customer {order.customer_id.slice(0, 8)}</span></div><p className="mt-2 text-sm font-semibold">{items.map((item) => `${item.product_name} × ${item.quantity}`).join(" · ")}</p><p className="mt-1 text-xs text-slate-500">{address?.recipient_name} · {address?.phone}<br/>{address?.full_address}</p><p className="mt-2 text-sm font-extrabold text-blue-700">Total {money(order.total_amount)} · Ongkir {money(order.shipping_cost)}</p></div><div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-bold text-slate-600">Status<select className={inputClass} name="status" defaultValue={order.status}>{Object.entries(productStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className="text-xs font-bold text-slate-600">Ongkir (Rp)<input className={inputClass} name="shipping_cost" type="number" min="0" defaultValue={order.shipping_cost}/></label><label className="flex items-center gap-2 text-xs font-bold text-slate-600 sm:col-span-2"><input type="checkbox" name="shipping_confirmed" defaultChecked={order.shipping_confirmed}/> Ongkir sudah diperiksa; izinkan pembayaran</label><label className="text-xs font-bold text-slate-600 sm:col-span-2">Nomor resi<input className={inputClass} name="tracking_number" defaultValue={order.tracking_number ?? ""}/></label><div className="sm:col-span-2"><button className={buttonClass}>Simpan pesanan</button></div></div></form>;
      })}</div>}
    </section>

    <section id="pesanan-jasa" className="mt-10 scroll-mt-6"><div className="mb-3"><h2 className="text-xl font-black">Pesanan jasa cuci</h2><p className="mt-1 text-sm text-slate-500">Bantu koreksi status jika diperlukan; pembaruan normal dilakukan mitra.</p></div>
      {serviceOrderList.length === 0 ? <div className="sh-page-card p-5 text-sm text-slate-500">Belum ada pesanan jasa.</div> : <div className="grid gap-3">{serviceOrderList.map((order) => {
        const items = orderItems(order.service_order_items);
        return <form action={updateServiceOrder} className="sh-page-card flex flex-wrap items-center justify-between gap-4 p-5" key={order.id}><input type="hidden" name="orderId" value={order.id}/><div><b>{partnerName(order.partners) ?? "Mitra"}</b><p className="mt-1 text-xs text-slate-500">#{order.id.slice(0, 8).toUpperCase()} · {date(order.created_at)} · {items.map((item) => `${item.service_name} (${item.pair_count} pasang)`).join(" · ")}</p><p className="mt-1 text-sm font-bold text-blue-700">{money(order.total_amount)}</p></div><div className="flex items-center gap-2"><select className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" name="status" defaultValue={order.status}>{Object.entries(serviceStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><button className={buttonClass}>Simpan</button></div></form>;
      })}</div>}
    </section>
  </div><SiteFooter/></main>;
}
