import { SiteFooter, SiteHeader } from "@/components/site-header";
import { createClient } from "@/lib/supabase/server";
import { requireAuthenticated } from "@/lib/auth/require-authenticated";
import { Storefront } from "./storefront";
import "../secondary.css";
import "../site-overrides.css";
import "../extra-overrides.css";
import "./cart-dock.css";

export const dynamic = "force-dynamic";

export default async function TokoAlatPage() {
  await requireAuthenticated("/toko-alat");
  const supabase = await createClient();
  const [{ data: products }, { data: categories }, { data: { user } }] = await Promise.all([
    supabase.from("products").select("id,name,description,price,stock,photo_url,category_id").eq("is_active", true).order("created_at", { ascending: false }),
    supabase.from("product_categories").select("id,name").order("name"),
    supabase.auth.getUser(),
  ]);
  let cartCount = 0;
  let cartItems: Array<{ productId: string; name: string; quantity: number; price: number; stock: number }> = [];
  let signedIn = false;
  let isAdmin = false;
  if (user) {
    const { data: profile } = await supabase.from("users").select("role").eq("id", user.id).maybeSingle();
    signedIn = profile?.role === "customer";
    isAdmin = profile?.role === "admin";
    if (signedIn) {
      const { data: cart } = await supabase.from("cart_items").select("quantity,products(id,name,price,stock)").eq("user_id", user.id);
      cartItems = (cart ?? []).flatMap((item) => {
        const product = Array.isArray(item.products) ? item.products[0] : item.products;
        return product ? [{ productId: product.id, name: product.name, quantity: item.quantity, price: product.price, stock: product.stock }] : [];
      });
      cartCount = cartItems.reduce((total, item) => total + item.quantity, 0);
    }
  }

  return <main className="sh-sub-page"><SiteHeader active="/toko-alat" showBack={false}/><div className="sh-sub-content">
    <div className="sh-sub-crumb">Beranda &nbsp;›&nbsp; Toko Alat Cuci Sepatu</div>
    <div className="sh-shop-banner"><div><span className="sh-sub-pill">✦ TOKO ALAT SIKATHALUS</span><h1>{isAdmin ? <>Kelola Produk<br/>Toko Alat</> : <>Perlengkapan Perawatan Sepatu<br/>Untuk Rawat Sepatu Sendiri</>}</h1><p>{isAdmin ? "Atur katalog, harga, stok, dan status produk melalui dashboard admin." : "Pilih produk, tambahkan ke keranjang, lalu isi alamat pengiriman saat checkout."}</p></div><div className="sh-shop-voucher"><small>{isAdmin ? "MODE ADMIN" : "PEMBAYARAN"}</small><b>{isAdmin ? "KELOLA KATALOG" : "AMAN & TERCATAT"}</b><span>{isAdmin ? "Produk tidak bisa dibeli dari akun admin" : "Pesanan tercatat sebelum pembayaran"}</span></div></div>
    <Storefront products={products ?? []} categories={categories ?? []} cartCount={cartCount} cartItems={cartItems} signedIn={signedIn} isAdmin={isAdmin}/>
  </div><SiteFooter/></main>;
}
