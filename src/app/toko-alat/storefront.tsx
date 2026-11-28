"use client";

import Link from "next/link";
import Image from "next/image";
import { useActionState, useMemo, useState } from "react";
import { addProductToCart, changeCartQuantity } from "./actions";

type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  photo_url: string | null;
  category_id: string | null;
};
type Category = { id: string; name: string };
type CartLine = { productId: string; name: string; quantity: number; price: number; stock: number };

export function Storefront({ products, categories, cartCount, cartItems, signedIn, isAdmin }: {
  products: Product[];
  categories: Category[];
  cartCount: number;
  cartItems: CartLine[];
  signedIn: boolean;
  isAdmin: boolean;
}) {
  const [cartState, addToCartAction, adding] = useActionState(addProductToCart, {});
  const [category, setCategory] = useState("Semua");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("relevance");
  const filtered = useMemo(() => products.filter((product) =>
    (category === "Semua" || product.category_id === category)
    && `${product.name} ${product.description ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()),
  ).sort((a, b) => sort === "price-asc" ? a.price - b.price : sort === "price-desc" ? b.price - a.price : a.name.localeCompare(b.name, "id")), [category, products, query, sort]);

  return <>
    <div className="sh-catalog-toolbar"><label className="sh-catalog-search"><span>⌕</span><input aria-label="Cari produk" placeholder="Cari sabun, sikat, atau perlengkapan..." value={query} onChange={(event) => setQuery(event.target.value)}/></label><select className="sh-sort-select" aria-label="Urutkan produk" value={sort} onChange={(event) => setSort(event.target.value)}><option value="relevance">Nama produk</option><option value="price-asc">Harga terendah</option><option value="price-desc">Harga tertinggi</option></select></div>
    <div className="sh-shop-layout"><aside className="sh-page-card sh-shop-sidebar"><h2>Kategori Perlengkapan</h2><button className={category === "Semua" ? "active" : ""} onClick={() => setCategory("Semua")}><span>{products.length}</span>Semua Produk</button>{categories.map((item) => <button className={category === item.id ? "active" : ""} key={item.id} onClick={() => setCategory(category === item.id ? "Semua" : item.id)}><span>{products.filter((product) => product.category_id === item.id).length}</span>{item.name}</button>)}<div className="sh-filter-group"><h3>{isAdmin ? "Kelola Katalog" : "Info Keranjang"}</h3><p className="text-xs leading-5 text-slate-500">{isAdmin ? "Akun admin tidak melakukan pembelian. Ubah nama, harga, stok, foto, dan status produk dari dashboard." : "Stok akan diperiksa kembali saat checkout. Ongkos kirim dikonfirmasi admin sebelum pembayaran."}</p>{isAdmin ? <Link className="sh-primary-link mt-2" style={{ color: "#fff" }} href="/admin#produk">Kelola produk →</Link> : <Link className="sh-primary-link mt-2" href={signedIn ? "/toko-alat/checkout" : "/login"}>Lanjut checkout →</Link>}</div></aside>
      <section><div className="sh-shop-categories"><button className={category === "Semua" ? "active" : ""} onClick={() => setCategory("Semua")}>Semua</button>{categories.map((item) => <button className={category === item.id ? "active" : ""} key={item.id} onClick={() => setCategory(item.id)}>{item.name}</button>)}</div><div className="sh-shop-result-count">Menampilkan {filtered.length} produk <span>· Stok terbaru</span></div>
        {cartState.success && <p role="status" className="sh-cart-feedback success">{cartState.success}</p>}{cartState.error && <p role="alert" className="sh-cart-feedback error">{cartState.error}</p>}
        {filtered.length ? <div className="sh-catalog-grid">{filtered.map((product, index) => <article className="sh-page-card sh-catalog-card" key={product.id}><div className={`sh-catalog-art ${index % 3 === 1 ? "brush" : index % 3 === 2 ? "spray" : "foam"}`}>{product.photo_url ? <Image src={product.photo_url} width={320} height={320} unoptimized alt={product.name} className="h-full w-full object-cover"/> : <i className="sh-catalog-object"/>}<span>{product.stock > 0 ? "Stok tersedia" : "Habis"}</span></div><div className="sh-catalog-body"><h3>{product.name}</h3><p>{product.description || "Perlengkapan untuk merawat sepatu."}</p><strong>Rp{product.price.toLocaleString("id-ID")}</strong>{isAdmin ? <Link className="mt-2 block rounded-lg bg-blue-600 px-3 py-2.5 text-center text-xs font-extrabold text-white hover:bg-blue-700" style={{ color: "#fff" }} href="/admin#produk">Kelola produk →</Link> : signedIn ? <form action={addToCartAction}><input type="hidden" name="productId" value={product.id}/><button disabled={product.stock < 1 || adding}>{adding ? "Menambahkan…" : product.stock > 0 ? "+ Tambah ke Keranjang" : "Stok habis"}</button></form> : <Link className="mt-2 block rounded-lg bg-blue-50 px-3 py-2.5 text-center text-xs font-extrabold text-blue-700 hover:bg-blue-100" href="/login">Masuk untuk membeli →</Link>}</div></article>)}</div> : <div className="sh-page-card sh-empty-hint">{products.length === 0 ? "Belum ada produk aktif. Admin dapat menambahkannya dari dashboard admin." : "Produk tidak ditemukan. Coba kata kunci atau kategori lain."}</div>}
      </section></div>
    {!isAdmin && <div className="sh-cart-dock">
      <div className="sh-cart-dock-main"><div className="sh-cart-summary"><span className="sh-cart-dock-icon">🛒</span><span><b>Keranjang · {cartCount} barang</b><small>{cartItems.length ? `${cartItems.length} jenis produk` : "Keranjang kamu masih kosong"}</small></span></div><Link aria-disabled={!cartCount} className={!cartCount ? "disabled" : ""} href={cartCount ? "/toko-alat/checkout" : "#"}>Lanjut checkout <span aria-hidden="true">→</span></Link></div>
      {cartItems.length > 0 && <div className="sh-cart-lines">{cartItems.map((item) => <div className="sh-cart-line" key={item.productId}><div className="sh-cart-line-info"><b>{item.name}</b><small>Rp{item.price.toLocaleString("id-ID")} · Subtotal Rp{(item.price * item.quantity).toLocaleString("id-ID")}</small></div><div className="sh-quantity-controls"><form action={changeCartQuantity}><input type="hidden" name="productId" value={item.productId}/><input type="hidden" name="change" value="-1"/><button aria-label={`Kurangi jumlah ${item.name}`}>−</button></form><strong>{item.quantity}</strong><form action={changeCartQuantity}><input type="hidden" name="productId" value={item.productId}/><input type="hidden" name="change" value="1"/><button aria-label={`Tambah jumlah ${item.name}`} disabled={item.quantity >= item.stock}>+</button></form></div></div>)}</div>}
    </div>}
  </>;
}
