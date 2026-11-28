import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import { CheckoutForm } from "./checkout-form";
import "../../secondary.css";
import "../../site-overrides.css";
import "../../extra-overrides.css";

export const dynamic = "force-dynamic";
const money = (value: number) => `Rp${value.toLocaleString("id-ID")}`;

export default async function ProductCheckoutPage() {
  const { user, profile } = await requireRole("customer");
  const supabase = await createClient();
  const { data } = await supabase.from("cart_items").select("id,quantity,products(id,name,description,price,stock,is_active)").eq("user_id", user.id);
  const items = (data ?? []).map((row) => {
    const product = Array.isArray(row.products) ? row.products[0] : row.products;
    if (!product) return null;
    return { id: product.id, name: product.name, price: product.price, stock: product.stock, active: product.is_active, quantity: row.quantity };
  }).filter((item): item is NonNullable<typeof item> => item !== null);
  const subtotal = items.reduce((total, item) => total + item.price * item.quantity, 0);
  const stockIssue = items.some((item) => !item.active || item.stock < item.quantity);

  return <main className="sh-sub-page"><SiteHeader active="/toko-alat"/><div className="sh-sub-content">
    <div className="sh-sub-crumb"><Link href="/toko-alat">Toko Alat</Link> &nbsp;›&nbsp; Checkout</div>
    <div className="sh-sub-hero"><div><span className="sh-sub-pill">CHECKOUT TOKO</span><h1>Selesaikan Pesanan</h1><p>Isi alamat penerima. Pesanan akan tercatat di akunmu.</p></div></div>
    {items.length === 0 ? <section className="sh-page-card sh-order-empty"><span>🛒</span><h2>Keranjang masih kosong</h2><p>Pilih produk dari toko alat sebelum checkout.</p><Link href="/toko-alat">Kembali ke Toko Alat</Link></section> : <div className="grid items-start gap-5 lg:grid-cols-[1.1fr_.9fr]">
      <CheckoutForm defaultName={profile.full_name} defaultPhone={profile.phone ?? ""} subtotal={subtotal} stockIssue={stockIssue}/>
      <aside className="sh-page-card p-5 sm:p-7"><h2 className="text-lg font-black">Ringkasan belanja</h2><div className="mt-4 grid gap-3">{items.map((item) => <div className="flex justify-between gap-3 border-b border-slate-100 pb-3 text-sm" key={item.id}><div><b>{item.name}</b><p className="mt-1 text-xs text-slate-500">{item.quantity} × {money(item.price)} · Stok {item.stock}</p></div><b>{money(item.price * item.quantity)}</b></div>)}</div><div className="mt-4 flex justify-between text-sm"><span>Subtotal produk</span><b>{money(subtotal)}</b></div><div className="mt-2 flex justify-between text-sm text-slate-500"><span>Ongkir</span><span>Dikonfirmasi admin</span></div><div className="mt-4 flex justify-between border-t border-slate-200 pt-4 text-base font-black"><span>Total sementara</span><strong className="text-blue-700">{money(subtotal)}</strong></div><p className="mt-4 text-xs leading-5 text-slate-500">Pembayaran online akan dilakukan setelah ongkos kirim ditentukan. Status pesanan dapat dilihat di <Link className="font-bold text-blue-700" href="/pesanan-saya">Pesanan Saya</Link>.</p></aside>
    </div>}
  </div><SiteFooter/></main>;
}
