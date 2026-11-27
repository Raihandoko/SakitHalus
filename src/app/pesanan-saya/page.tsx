import Link from "next/link";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { PayOrderButton } from "./pay-order-button";
import "../secondary.css";
import "../site-overrides.css";
import "../extra-overrides.css";

export const dynamic = "force-dynamic";

const serviceStatus: Record<string, string> = {
  awaiting_confirmation: "Menunggu Konfirmasi", accepted: "Pesanan Diterima", washing: "Sedang Dicuci",
  finished: "Selesai Dicuci", ready_for_pickup: "Siap Diambil", delivered: "Selesai", cancelled: "Dibatalkan",
};
const serviceStages = ["Diterima", "Antrian", "Proses", "QC", "Siap"];
const serviceStageIndex: Record<string, number> = {
  awaiting_confirmation: -1, accepted: 0, washing: 2, finished: 3, ready_for_pickup: 4, delivered: 4,
};
const productStatus: Record<string, string> = {
  pending_payment: "Menunggu Pembayaran", paid: "Dibayar", packing: "Sedang Dikemas",
  shipped: "Dikirim", completed: "Selesai", cancelled: "Dibatalkan",
};
const money = (value: number) => `Rp${value.toLocaleString("id-ID")}`;
const date = (value: string) => new Date(value).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

export default async function MyOrdersPage({ searchParams }: { searchParams: Promise<{ checkout?: string }> }) {
  const params = await searchParams;
  const { user } = await requireRole("customer");
  const supabase = await createClient();
  const [{ data: services }, { data: products }] = await Promise.all([
    supabase.from("service_orders").select("id,status,total_amount,created_at,method,payment_method,partners(business_name),service_order_items(service_name,pair_count)").eq("customer_id", user.id).order("created_at", { ascending: false }).limit(20),
    supabase.from("product_orders").select("id,status,total_amount,shipping_cost,shipping_confirmed,tracking_number,created_at,product_order_items(product_name,quantity)").eq("customer_id", user.id).order("created_at", { ascending: false }).limit(20),
  ]);
  const serviceOrders = services ?? [];
  const productOrders = products ?? [];
  const hasOrders = serviceOrders.length + productOrders.length > 0;
  const justCreated = productOrders.some((order) => order.id === params.checkout);

  return <main className="sh-sub-page"><SiteHeader/><div className="sh-sub-content">
    <div className="sh-sub-crumb"><Link href="/">Beranda</Link> &nbsp;›&nbsp; Pesanan Saya</div>
    <div className="sh-sub-hero"><div><span className="sh-sub-pill">RIWAYAT &amp; STATUS</span><h1>Pesanan Saya</h1><p>Pantau perjalanan pesanan jasa cuci dan belanja produkmu.</p></div><span className="sh-sub-pill">Terakhir diperbarui: hari ini</span></div>
    {justCreated && <div className="sh-page-card mb-4 border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900"><b>Checkout berhasil.</b> Pesanan tercatat dan menunggu admin mengonfirmasi ongkos kirim. Pembayaran belum dilakukan.</div>}
    <div className="sh-orders-tabs"><a className="active" href="#all">Semua ({serviceOrders.length + productOrders.length})</a><a href="#service-orders">Jasa Cuci ({serviceOrders.length})</a><a href="#product-orders">Pembelian Alat &amp; Produk ({productOrders.length})</a></div>
    {!hasOrders && <section className="sh-page-card sh-order-empty"><span>▤</span><h2>Belum ada pesanan</h2><p>Pesanan jasa cuci atau produk yang kamu buat akan muncul di sini.</p><Link href="/jasa-cuci">Cari Jasa Cuci</Link> <Link className="sh-order-shop-link" href="/toko-alat">Jelajahi Toko Alat</Link></section>}
    {serviceOrders.length > 0 && <section id="service-orders"><h2 className="sh-order-section-title">Pesanan jasa cuci</h2>{serviceOrders.map((order) => {
      const items = (order.service_order_items ?? []) as Array<{ service_name: string; pair_count: number }>;
      const currentStage = serviceStageIndex[order.status] ?? -1;
      const cancelled = order.status === "cancelled";
      const orderSummary = items.length ? items.map((item) => `${item.service_name} (${item.pair_count} pasang)`).join(" · ") : "Rincian layanan sedang dimuat.";
      return <article className="sh-page-card sh-order-card" key={order.id}><div className="sh-order-card-head"><div><b>{(order.partners as { business_name?: string } | null)?.business_name ?? "Mitra SikatHalus"}</b><small>{order.id.slice(0,8).toUpperCase()} &nbsp;·&nbsp; {date(order.created_at)}</small></div><span className="sh-order-state">{serviceStatus[order.status] ?? order.status}</span></div><div className="sh-order-card-body"><div><h3>{orderSummary}</h3><p>{order.method === "pickup" ? "Dijemput mitra" : "Antar sendiri ke toko"} · {order.payment_method === "cash_on_delivery" ? "Bayar di tempat" : "Pembayaran online"}</p></div><strong>{money(order.total_amount)}</strong></div>
        {cancelled ? <p className="sh-order-cancel-note">Pesanan ini dibatalkan.</p> : <div className="sh-order-timeline" aria-label={`Tahap pesanan: ${serviceStatus[order.status] ?? order.status}`}>{serviceStages.map((stage, index) => <div className={`sh-order-stage ${index <= currentStage ? "done" : ""}`} key={stage}><span>{index <= currentStage ? "✓" : index + 1}</span><small>{stage}</small></div>)}</div>}
      </article>;
    })}</section>}
    {productOrders.length > 0 && <section id="product-orders"><h2 className="sh-order-section-title">Pesanan produk</h2>{productOrders.map((order) => {
      const items = (order.product_order_items ?? []) as Array<{ product_name: string; quantity: number }>;
      return <article className="sh-page-card sh-order-card" key={order.id}><div className="sh-order-card-head"><div><b>Pesanan Toko Alat</b><small>{order.id.slice(0,8).toUpperCase()} &nbsp;·&nbsp; {date(order.created_at)}</small></div><span className="sh-order-state">{productStatus[order.status] ?? order.status}</span></div><div className="sh-order-card-body"><div><h3>{items.length ? items.map((item) => `${item.product_name} × ${item.quantity}`).join(" · ") : "Perlengkapan perawatan sepatu"}</h3><p>{order.status === "pending_payment" ? order.shipping_confirmed ? `Ongkir ${money(order.shipping_cost)} · Total ${money(order.total_amount)}` : "Menunggu admin memastikan ongkos kirim." : order.tracking_number ? `Nomor resi: ${order.tracking_number}` : "Status pengemasan dan pengiriman."}</p></div><strong>{money(order.total_amount)}</strong></div>{order.status === "pending_payment" && (order.shipping_confirmed ? <PayOrderButton orderId={order.id}/> : <p className="mt-3 text-xs text-slate-500">Tombol pembayaran muncul setelah admin mengonfirmasi ongkos kirim.</p>)}</article>;
    })}</section>}
  </div><SiteFooter/></main>;
}
