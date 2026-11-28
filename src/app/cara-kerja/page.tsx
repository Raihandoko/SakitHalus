import { SiteFooter, SiteHeader } from "@/components/site-header";
import { requireAuthenticated } from "@/lib/auth/require-authenticated";
import "../secondary.css";
import "../site-overrides.css";
import "../extra-overrides.css";
import "./cara-kerja.css";

const steps = [
  { title: "Cari & Pilih", text: "Temukan mitra cuci terdekat atau pilih perlengkapan sepatu dari toko SikatHalus.", items: ["Lihat rating, layanan, dan harga", "Pilih jasa atau produk sesuai kebutuhan", "Bandingkan mitra di sekitar kamu"] },
  { title: "Antar atau Dijemput", text: "Pilih cara yang paling nyaman. Mitra mengelola penjemputan untuk pesanan layanan jemput.", items: ["Antar langsung ke gerai", "Pilih jadwal penjemputan oleh mitra", "Pantau perubahan status pesanan"] },
  { title: "Sepatu Kinclong", text: "Mitra merawat sepatu sesuai layanan yang dipilih dan kamu bisa memberi ulasan setelah selesai.", items: ["Layanan transparan dengan estimasi", "Foto dan catatan pesanan tersimpan", "Garansi cuci ulang sesuai ketentuan mitra"] },
];

export default async function CaraKerjaPage() {
  await requireAuthenticated("/cara-kerja");
  return <main className="sh-sub-page"><SiteHeader active="/cara-kerja" showBack={false}/><div className="sh-sub-content">
    <div className="sh-sub-crumb">Beranda &nbsp;›&nbsp; Cara Kerja</div><div className="sh-sub-hero"><div><span className="sh-sub-pill">LANGKAH MUDAH</span><h1>Perawatan sepatu, tanpa repot.</h1><p>Pesan jasa cuci atau beli perlengkapan perawatan dengan alur yang jelas dari awal sampai selesai.</p></div></div>
    <div className="sh-how-grid">{steps.map((step, index) => <article className="sh-page-card sh-how-card" key={step.title}><span>{index + 1}</span><h2>{step.title}</h2><p>{step.text}</p></article>)}</div>
    <div className="sh-how-detail"><article className="sh-page-card"><h2>Pesan jasa cuci sepatu</h2><ol>{steps[0].items.concat(steps[1].items, steps[2].items).map((item) => <li key={item}>{item}</li>)}</ol></article><article className="sh-page-card"><h2>Belanja produk perawatan</h2><ol><li>Pilih produk dan masukkan ke keranjang.</li><li>Isi alamat pengiriman dan pilih metode pembayaran.</li><li>Pantau status pesanan sampai produk tiba.</li></ol></article></div>
  </div><SiteFooter/></main>;
}
