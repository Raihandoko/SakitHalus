"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { UserMenuClient } from "./user-menu-client";
import { roleHome } from "@/lib/auth/roles";
import type { UserInfo } from "./site-header";
import { logout } from "@/app/(auth)/actions";
import { ShoeMark } from "./shoe-mark";

type IconName = "pin" | "search" | "arrow" | "star" | "check" | "spark" | "bag" | "shoe" | "clock" | "shield" | "chevron" | "map" | "heart";

function Icon({ name, size = 18, className = "" }: { name: IconName; size?: number; className?: string }) {
  const shared = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const, className };
  const paths: Record<IconName, React.ReactNode> = {
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></>,
    arrow: <><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></>,
    star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/>,
    check: <path d="m5 12 4 4L19 6"/>,
    spark: <><path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z"/><path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z"/></>,
    bag: <><path d="M5 8h14l1 12H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></>,
    shoe: <><path d="M3 15.5c2.7.3 5.2-.2 7-1.7l2.8-2.4 3.2 3c1.2 1.1 2.4 1.6 4 1.6 1.1 0 1.8.8 1.8 1.8v1H5.2A2.2 2.2 0 0 1 3 16.6v-1.1Z"/><path d="m11 13 1.2 1.5M8.3 14.5l1.1 1.1M6 15.2l.7 1"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    shield: <><path d="M12 3 20 6v5c0 5-3.4 8.5-8 10-4.6-1.5-8-5-8-10V6l8-3Z"/><path d="m9 12 2 2 4-4"/></>,
    chevron: <path d="m7 10 5 5 5-5"/>,
    map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z"/><path d="M9 3v15M15 6v15"/></>,
    heart: <path d="M20.8 8.8c0 5.2-8.8 11-8.8 11S3.2 14 3.2 8.8a4.5 4.5 0 0 1 8.8-1.3 4.5 4.5 0 0 1 8.8 1.3Z"/>,
  };
  return <svg {...shared}>{paths[name]}</svg>;
}

function Brand({ compact = false }: { compact?: boolean }) {
  return <Link className={`sh-brand${compact ? " sh-brand-compact" : ""}`} href="/" aria-label="SikatHalus beranda">
    <span className="sh-brand-mark"><ShoeMark size={20} /></span>
    <span>Sikat<span>Halus</span><i>.</i></span>
  </Link>;
}

function Sneaker({ color = "blue", className = "" }: { color?: "blue" | "white" | "mint"; className?: string }) {
  return <svg className={`sh-sneaker sh-sneaker-${color} ${className}`} viewBox="0 0 360 235" role="img" aria-label="Ilustrasi sepatu sneakers bersih">
    <defs>
      <linearGradient id={`shoe-upper-${color}`} x1="0" x2="1" y1="0" y2="1"><stop stopColor={color === "blue" ? "#fff" : color === "mint" ? "#effffb" : "#fff"}/><stop offset="1" stopColor={color === "blue" ? "#dbe8ff" : color === "mint" ? "#d5f7ec" : "#e5edff"}/></linearGradient>
      <linearGradient id={`shoe-sole-${color}`} x1="0" x2="0" y1="0" y2="1"><stop stopColor="#fff"/><stop offset="1" stopColor="#d7e1f5"/></linearGradient>
      <filter id={`shoe-shadow-${color}`} x="-20%" y="-25%" width="150%" height="170%"><feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#4269b8" floodOpacity=".17"/></filter>
    </defs>
    <g filter={`url(#shoe-shadow-${color})`} transform="rotate(-5 180 120)">
      <path d="M41 147c21 2 49-2 69-17l43-34c10-8 22-7 31 3l40 42c12 12 30 19 49 19h23c14 0 24 8 24 20s-11 20-27 20H73c-23 0-37-12-36-31l4-22Z" fill={`url(#shoe-upper-${color})`} stroke="#c8d7f1" strokeWidth="3"/>
      <path d="m147 98 11-11c10-9 23-8 33 2l47 48-25 22-62-61Z" fill={color === "blue" ? "#3975ed" : color === "mint" ? "#2ab89b" : "#536f9f"}/>
      <path d="M59 153c26 3 48-3 65-16l23-18 22 22-20 17c-22 18-49 26-86 23l-4-28Z" fill={color === "blue" ? "#6f9af7" : color === "mint" ? "#8de0cd" : "#c3d2ed"} opacity=".9"/>
      <path d="m175 111 26 24m-37-11 26 23m-39-12 24 21" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round"/>
      <path d="M44 180c46 7 82 0 111-17 28-16 40-15 68 3 18 12 41 16 76 13 10-1 18 4 18 12 0 10-10 15-26 15H72c-19 0-30-8-31-20l3-6Z" fill={`url(#shoe-sole-${color})`} stroke="#c7d4ea" strokeWidth="3"/>
      <path d="M86 190h201" stroke="#aec1e1" strokeWidth="3" strokeLinecap="round" strokeDasharray="8 8"/>
    </g>
  </svg>;
}

const partners = [
  { name: "CleanKicks Tembalang", distance: "0,8 km", rating: "4.9", reviews: "1.240", price: "25.000", note: "Gratis Jemput", color: "mint", initials: "CK" },
  { name: "ShoeShine Undip Pleburan", distance: "1,4 km", rating: "4.8", reviews: "850", price: "30.000", note: "Buka Sekarang", color: "blue", initials: "SS" },
  { name: "SneakerLab Simpang Lima", distance: "2,5 km", rating: "4.9", reviews: "1.021", price: "35.000", note: "Spesialis Sneaker", color: "sky", initials: "SL" },
  { name: "KicksHero Banyumanik", distance: "3,1 km", rating: "4.7", reviews: "620", price: "20.000", note: "Express 3 Jam", color: "peach", initials: "KH" },
];

const products = [
  { name: "Sikathalus Pro Foam Cleaner 250ml", price: "45.000", tag: "Best Seller", detail: "Untuk semua jenis sepatu", color: "foam" },
  { name: "Premium Horsehair Brush", price: "38.000", tag: "Diskon 15%", detail: "Bulu kuda lembut", color: "brush" },
  { name: "Shoe Deodorizer Spray Fresh 100ml", price: "29.000", tag: "Favorit", detail: "Segar lebih lama", color: "spray" },
  { name: "Nano Water Repellent Shield Spray", price: "59.000", tag: "Baru", detail: "Perlindungan anti air", color: "shield" },
];

function PartnerArt({ tone, initials }: { tone: string; initials: string }) {
  return <div className={`sh-partner-art sh-tone-${tone}`}>
    <span className="sh-art-spark sh-art-spark-one">✦</span><span className="sh-art-spark sh-art-spark-two">✧</span>
    <div className="sh-shop-window"><span/><span/><span/></div>
    <div className="sh-shop-sign">{initials}<small>SHOE CARE</small></div>
    <div className="sh-art-floor"/><ShoeIllustrationSmall />
  </div>;
}

function ShoeIllustrationSmall() {
  return <div className="sh-art-shoe"><Icon name="shoe" size={62}/></div>;
}

function ProductArt({ color }: { color: string }) {
  return <div className={`sh-product-art sh-product-${color}`}>
    <span className="sh-product-glint">✦</span>
    {color === "brush" ? <div className="sh-brush-object"><i/><b/><span/></div> :
      <div className={`sh-bottle sh-bottle-${color}`}><i/><b/><span/></div>}
    <div className="sh-product-ground"/>
  </div>;
}

function LocationSearch() {
  const router = useRouter();
  const [location, setLocation] = useState("Semarang, Jawa Tengah");
  const [message, setMessage] = useState("");
  const useLocation = () => {
    if (!navigator.geolocation) { setMessage("Browser ini belum mendukung lokasi otomatis."); return; }
    setMessage("Meminta lokasi perangkat… Pastikan izin lokasi di browser diizinkan.");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setMessage("Lokasi ditemukan. Membuka daftar mitra terdekat…");
        router.push(`/jasa-cuci?lat=${latitude}&lng=${longitude}&radius=5`);
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) setMessage("Izin lokasi ditolak. Izinkan akses lokasi di pengaturan browser lalu coba lagi.");
        else if (error.code === error.POSITION_UNAVAILABLE) setMessage("Lokasi perangkat belum bisa ditemukan. Periksa GPS atau koneksi internet.");
        else setMessage("Pencarian lokasi terlalu lama. Coba lagi.");
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    router.push(`/jasa-cuci?lokasi=${encodeURIComponent(location)}`);
  };
  return <form className="sh-location-search" onSubmit={submit}>
    <label className="sh-location-field"><Icon name="pin" size={18}/><span className="sh-sr-only">Lokasi kamu</span><input value={location} onChange={(event) => setLocation(event.target.value)} aria-label="Lokasi kamu" /></label>
    <button className="sh-location-submit" type="submit">Cari Sekarang <Icon name="arrow" size={17}/></button>
    <button className="sh-location-detect" type="button" onClick={useLocation}><Icon name="map" size={15}/> Gunakan lokasi saya</button>
    {message && <span className="sh-location-message" role="status">{message}</span>}
  </form>;
}

export default function HomePageContent({ userInfo }: { userInfo: UserInfo | null }) {
  return <main className="sh-page">
    <div className="sh-topline"><div className="sh-container sh-topline-inner"><span><Icon name="shield" size={13}/> Marketplace perawatan sepatu terpercaya</span><span>Area layanan Semarang, Jawa Tengah <Icon name="chevron" size={13}/></span></div></div>
    <header className="sh-header">
      <div className="sh-container sh-header-inner">
        <Brand/>
        <nav className="sh-main-nav" aria-label="Navigasi utama"><Link className="active" href="/">Beranda</Link><Link href="/jasa-cuci">Jasa Cuci</Link><Link href="/toko-alat">Toko Alat</Link><Link href="/cara-kerja">Cara Kerja</Link></nav>
        <div className="sh-header-actions"><Link href="/pesanan-saya" className="sh-order-link">Pesanan Saya</Link>{userInfo ? (
              <UserMenuClient userInfo={userInfo} logoutAction={logout} />
            ) : (
              <div className="sh-guest-actions"><Link href="/login" className="sh-signin">Masuk</Link><Link href="/register" className="sh-button sh-button-small">Daftar <Icon name="arrow" size={15}/></Link></div>
            )}</div>
        <Link className="sh-mobile-account" href={userInfo ? (userInfo.role === "admin" ? "/admin" : roleHome[userInfo.role]) : "/account"} aria-label="Akun">{userInfo ? <span style={{ width: 28, height: 28, borderRadius: "50%", display: "grid", placeItems: "center", background: "linear-gradient(135deg,#77a0f3,#2864e8)", color: "#fff", fontSize: 12, fontWeight: 900 }}>{userInfo.fullName.charAt(0).toUpperCase()}</span> : <Icon name="heart" size={19}/>}</Link>
      </div>
    </header>

    <section className="sh-hero" id="home">
      <div className="sh-container sh-hero-grid">
        <div className="sh-hero-copy">
          <span className="sh-eyebrow"><i/> PENCARIAN JASA SEPATU TERVERIFIKASI</span>
          <h1>Sepatu kotor?<br/><span>SikatHalus</span> solusinya.</h1>
          <p>Temukan jasa cuci sepatu profesional terdekat di kotamu atau beli perlengkapan perawatan sepatu terbaik dengan jaminan bersih tuntas.</p>
          <LocationSearch/>
          <div className="sh-trust-row"><span><Icon name="star" size={15}/> <b>4.9/5</b> Kepuasan Pelanggan</span><span><i className="sh-trust-divider"/><b>150+</b> Mitra Terverifikasi</span><span><Icon name="shield" size={15}/> Garansi 100%</span></div>
        </div>
        <div className="sh-hero-visual" aria-label="Ilustrasi perawatan sneakers">
          <div className="sh-hero-blob"/><div className="sh-hero-photo-grid"><i/><i/><i/><i/><i/><i/></div>
          <div className="sh-hero-visual-label"><span className="sh-live-dot"/> Clean Footwear Studio <span>✦ Fresh &amp; Sanitized</span></div>
          <div className="sh-hero-sneaker-wrap"><ShoeIllustrationSmall/><Sneaker className="sh-hero-sneaker"/></div>
          <div className="sh-floating-card sh-clean-card"><span className="sh-clean-icon"><Icon name="check" size={15}/></span><span><b>Deep Clean Complete</b><small>30 Menit yang lalu · Semarang</small></span><Icon name="check" className="sh-clean-check" size={17}/></div>
          <div className="sh-floating-card sh-rating-card"><span className="sh-avatar sh-avatar-one">D</span><span><b>Dipercaya mahasiswa</b><small><strong>4.9</strong> dari 5.0 · 1.240 ulasan</small></span></div>
        </div>
      </div>
    </section>

      <section className="sh-container sh-quick-cards" aria-label="Layanan SikatHalus">
      <Link className="sh-quick-card sh-quick-blue" href="/jasa-cuci"><div className="sh-quick-copy"><span className="sh-mini-label">MITRA TERDEKAT</span><h2>Cari Jasa Cuci Sepatu</h2><p>Temukan layanan terdekat dengan garansi hasil bersih, estimasi harga transparan, dan antar-jemput cepat langsung ke kos atau rumahmu.</p><span className="sh-button sh-button-white">Lihat Semua Mitra <Icon name="arrow" size={15}/></span></div><div className="sh-quick-illustration sh-quick-illustration-shoe"><Sneaker color="white"/></div></Link>
      <Link className="sh-quick-card sh-quick-lilac" href="/toko-alat"><div className="sh-quick-copy"><span className="sh-mini-label">PILIHAN PRODUK TERBAIK</span><h2>Belanja Alat Cuci Sepatu</h2><p>Dari sabun premium, foam cleaner tanpa air, hingga peralatan lengkap. Semua produk original dan aman untuk sepatumu.</p><span className="sh-button sh-button-white">Kunjungi Toko Alat <Icon name="arrow" size={15}/></span></div><div className="sh-quick-illustration sh-quick-illustration-bottle"><ProductArt color="foam"/></div></Link>
    </section>

    <section className="sh-section sh-container" id="nearby">
      <div className="sh-section-heading"><div><span className="sh-eyebrow"><i/> REKOMENDASI AREA TEMBALANG &amp; SEMARANG KOTA</span><h2>Jasa Cuci Sepatu Terdekat</h2><p>Pilih mitra terpercaya dengan layanan terbaik untuk sepatu kesayanganmu.</p></div><Link href="/jasa-cuci" className="sh-text-link">Lihat semua mitra <Icon name="arrow" size={16}/></Link></div>
      <div className="sh-partner-grid">{partners.map((partner) => <article className="sh-partner-card" key={partner.name}>
        <div className="sh-partner-image"><PartnerArt tone={partner.color} initials={partner.initials}/><span className="sh-card-badge"><Icon name="check" size={12}/>{partner.note}</span><button aria-label={`Simpan ${partner.name}`} className="sh-heart-button"><Icon name="heart" size={16}/></button></div>
        <div className="sh-partner-body"><div className="sh-partner-title"><h3>{partner.name}</h3><span className="sh-rating"><Icon name="star" size={13}/>{partner.rating}</span></div><div className="sh-partner-meta"><span><Icon name="pin" size={13}/>{partner.distance}</span><span><Icon name="shield" size={13}/>Terverifikasi</span></div><div className="sh-partner-bottom"><span>Mulai dari <b>Rp{partner.price}</b></span><Link href="/jasa-cuci" aria-label={`Lihat ${partner.name}`}><Icon name="arrow" size={17}/></Link></div></div>
      </article>)}</div>
    </section>

    <section className="sh-trust-strip"><div className="sh-container sh-trust-grid"><span><i><Icon name="shield"/></i><b>100% Original</b><small>Produk teruji dan terpilih</small></span><span><i><Icon name="check"/></i><b>Garansi Cuci Ulang</b><small>Jika belum bersih maksimal</small></span><span><i><Icon name="bag"/></i><b>Pembayaran Aman</b><small>QRIS &amp; transfer bank</small></span><span><i><Icon name="clock"/></i><b>Layanan Ramah</b><small>Respon cepat 24/7</small></span></div></section>

    <section className="sh-section sh-container" id="shop">
      <div className="sh-section-heading"><div><span className="sh-eyebrow"><i/> RINGKASAN PRODUK PILIHAN</span><h2>Favorit untuk Rawat Sepatumu</h2><p>Beberapa produk pilihan dari katalog SikatHalus.</p></div><Link href="/toko-alat" className="sh-text-link">Lihat semua produk <Icon name="arrow" size={16}/></Link></div>
      <div className="sh-product-grid sh-product-summary-grid">{products.slice(0, 3).map((product) => <article className="sh-product-card" key={product.name}>
        <div className="sh-product-image"><ProductArt color={product.color}/><span className="sh-product-tag">{product.tag}</span><button className="sh-heart-button" aria-label={`Simpan ${product.name}`}><Icon name="heart" size={16}/></button></div>
        <div className="sh-product-body"><div className="sh-product-rating"><Icon name="star" size={12}/> 4.9 <span>· 1.2k terjual</span></div><h3>{product.name}</h3><p>{product.detail}</p><div className="sh-product-price"><strong>Rp{product.price}</strong><Link href="/toko-alat" aria-label={`Lihat ${product.name} di toko`}><Icon name="bag" size={15}/> Lihat</Link></div></div>
      </article>)}</div>
    </section>

    <section className="sh-container sh-promo"><div className="sh-promo-copy"><span className="sh-promo-label"><Icon name="spark" size={14}/> PROMO SPESIAL PENGGUNA BARU</span><h2>Diskon 20% Khusus<br/>Pesanan Pertamamu!</h2><p>Gunakan kode promo untuk mendapatkan potongan langsung. Berlaku untuk seluruh mitra jasa cuci &amp; katalog toko alat di area Semarang.</p></div><div className="sh-coupon"><span>KODE KUPON</span><strong>SIKATBERSIH</strong><button aria-label="Salin kode kupon" onClick={(event) => { void navigator.clipboard?.writeText("SIKATBERSIH"); event.currentTarget.textContent = "Tersalin!"; }}>Salin kode <Icon name="check" size={15}/></button></div><span className="sh-promo-spark sh-promo-spark-a">✦</span><span className="sh-promo-spark sh-promo-spark-b">✧</span></section>

    <section className="sh-section sh-container" id="how-it-works"><div className="sh-section-title-center"><span className="sh-eyebrow"><i/> LANGKAH MUDAH</span><h2>Cara Kerja SikatHalus</h2><p>Ringkasnya, pilih layanan, atur antar atau jemput, lalu pantau status sepatu.</p></div><div className="sh-steps-grid"><article className="sh-step-card"><span>1</span><h3>Cari &amp; Pilih Layanan</h3><p>Pilih gerai terdekat di Semarang atau perlengkapan sesuai jenis bahan sepatumu.</p><small>Estimasi transparan</small></article><article className="sh-step-card"><span>2</span><h3>Antar atau Dijemput</h3><p>Antar sepatumu ke gerai atau atur penjemputan oleh mitra.</p><small>Pantau status pesanan</small></article><article className="sh-step-card"><span>3</span><h3>Sepatu Kinclong</h3><p>Terima sepatu yang dirawat sesuai layanan pilihanmu.</p><small>Garansi sesuai mitra</small></article></div><div className="sh-how-more"><Link href="/cara-kerja">Lihat cara kerja lengkap <Icon name="arrow" size={15}/></Link></div></section>

    <section className="sh-section sh-testimonials"><div className="sh-container"><div className="sh-section-heading"><div><span className="sh-eyebrow"><i/> ULASAN NYATA</span><h2>Testimoni Mahasiswa &amp; Pelanggan</h2></div><span className="sh-overall-rating"><Icon name="star" size={15}/> 4.9 / 5.0 Rata-rata kepuasan</span></div><div className="sh-review-grid"><article><div className="sh-stars">★★★★★ <small>5.0</small></div><p>“Layanan antar jemput CleanKicks Tembalang lewat SikatHalus benar-benar membantu banget pas lagi hectic ujian akhir. Sepatu putih kusamnya jadi kinclong luar biasa.”</p><strong>Rizky Adiputra</strong><small>Mahasiswa UNDIP</small></article><article><div className="sh-stars">★★★★★ <small>5.0</small></div><p>“Biasanya ragu cuci sepatu suede mahal ke tempat sembarangan. Di SikatHalus garansi jelas ada sertifikasi dan fotonya lengkap. Hasilnya bersih tuntas, bahan suede tetap halus.”</p><strong>Nadira Salsabila</strong><small>Anak Kost Pleburan</small></article><article><div className="sh-stars">★★★★★ <small>5.0</small></div><p>“Beli Starter Kit &amp; Foam Cleaner di Toko Alat SikatHalus. Pengirimannya instan dalam kota, formulanya aman gak bikin kuning sol karet. Recommended!”</p><strong>Kevin Danendra</strong><small>Sneakerhead Semarang</small></article></div></div></section>

    <footer className="sh-footer"><div className="sh-container sh-footer-main"><div className="sh-footer-brand"><Brand/><p>Platform pencarian jasa cuci sepatu dan marketplace perawatan sepatu nomor satu di Indonesia.</p><div className="sh-socials"><a href="#footer" aria-label="Instagram">◎</a><a href="#footer" aria-label="TikTok">♪</a><a href="#footer" aria-label="WhatsApp">◉</a><a href="#footer" aria-label="Youtube">▷</a></div></div><div><h3>Layanan Populer</h3><a href="#nearby">Deep Clean</a><a href="#nearby">Cuci Kilat</a><a href="#nearby">Unyellowing</a><a href="#nearby">Repaint</a></div><div><h3>Toko Alat</h3><a href="#shop">Starter Kit Pembersih</a><a href="#shop">Sikat Premium</a><a href="#shop">Sabun Khusus Sneaker</a><a href="#shop">Deodorizer Spray</a></div><div><h3>Bantuan &amp; Kebijakan</h3><a href="#footer">Cara Pemesanan</a><a href="#footer">Gabung Mitra Toko</a><a href="#footer">Kebijakan Privasi</a><a href="#footer">Hubungi Kami</a></div><div className="sh-payment-methods"><h3>Metode Pembayaran</h3><span>QRIS</span><span>BCA</span><span>Mandiri</span><span>BNI</span><span>GoPay</span><span>OVO</span><span>ShopeePay</span><small><Icon name="shield" size={13}/> Jaminan Bersih 100%</small></div></div><div className="sh-container sh-footer-bottom" id="footer">© 2025 SikatHalus. Hak Cipta Dilindungi. Seluruh transaksi dan layanan dilindungi enkripsi aman.</div></footer>

    <nav className="sh-mobile-dock" aria-label="Navigasi cepat"><Link href="/"><Icon name="shoe" size={19}/><span>Beranda</span></Link><Link href="/jasa-cuci"><Icon name="search" size={19}/><span>Jasa Cuci</span></Link><Link href="/toko-alat"><Icon name="bag" size={19}/><span>Toko Alat</span></Link>{userInfo ? <Link href={userInfo.role === "admin" ? "/admin" : roleHome[userInfo.role]}><Icon name="heart" size={19}/><span>{userInfo.role === "admin" ? "Admin" : "Akun"}</span></Link> : <Link href="/pesanan-saya"><Icon name="heart" size={19}/><span>Pesanan</span></Link>}</nav>
  </main>;
}
