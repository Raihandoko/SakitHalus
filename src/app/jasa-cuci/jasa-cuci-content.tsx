"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { NearbyMap, type MapPlace } from "@/components/nearby-map";

type NearbyPartner = {
  id: string;
  business_name: string;
  full_address: string;
  latitude: number;
  longitude: number;
  distance_m: number;
  average_rating: number | null;
  review_count: number;
  minimum_price: number | null;
  verified: boolean;
  approximate_location?: boolean;
  source_url?: string;
  description?: string | null;
  phone?: string | null;
  social_url?: string | null;
  social_label?: string | null;
  opening_hours?: unknown;
  services?: Array<string | { name: string; price_per_pair: number }>;
  info_note?: string;
};
type PlaceResult = { lat: number; lng: number; name: string };
const UNNES_CENTER = { lat: -7.0549, lng: 110.3830 };
const UNNES_LABEL = "Gerbang UNNES Sekaran, Gunungpati";

function serviceLabel(service: NonNullable<NearbyPartner["services"]>[number]) {
  return typeof service === "string" ? service : service.name;
}

function isPartnerOpenNow(hours: unknown) {
  if (!hours || typeof hours !== "object" || Array.isArray(hours)) return false;
  const today = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "Asia/Jakarta" }).format(new Date()).toLowerCase();
  const dayNames: Record<string, string[]> = {
    senin: ["senin", "monday"], selasa: ["selasa", "tuesday"], rabu: ["rabu", "wednesday"],
    kamis: ["kamis", "thursday"], jumat: ["jumat", "friday"], sabtu: ["sabtu", "saturday"], minggu: ["minggu", "sunday"],
  };
  const dayKey = Object.entries(dayNames).find(([, names]) => names.includes(today))?.[0];
  const values = hours as Record<string, unknown>;
  const value = dayNames[dayKey ?? ""]?.map((name) => values[name])?.find((item) => item !== undefined);
  if (value === undefined || value === null) return false;
  if (typeof value === "object" && !Array.isArray(value)) {
    const schedule = value as Record<string, unknown>;
    if (schedule.closed === true) return false;
    if (typeof schedule.open === "string" && typeof schedule.close === "string") {
      const [openHour, openMinute] = schedule.open.split(":").map(Number);
      const [closeHour, closeMinute] = schedule.close.split(":").map(Number);
      const timeParts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
      const currentMinutes = Number(timeParts.find((part) => part.type === "hour")?.value) * 60
        + Number(timeParts.find((part) => part.type === "minute")?.value);
      const openMinutes = openHour * 60 + openMinute;
      const closeMinutes = closeHour * 60 + closeMinute;
      return Number.isFinite(openMinutes) && Number.isFinite(closeMinutes)
        && (closeMinutes < openMinutes ? currentMinutes >= openMinutes || currentMinutes <= closeMinutes : currentMinutes >= openMinutes && currentMinutes <= closeMinutes);
    }
    return false;
  }
  if (typeof value !== "string") return false;
  if (/tutup|closed/i.test(value)) return false;
  if (/24\s*jam/i.test(value)) return true;
  const times = value.match(/(\d{1,2})[:.](\d{2})\s*[-–]\s*(\d{1,2})[:.](\d{2})/);
  if (!times) return false;
  const timeParts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  const currentMinutes = Number(timeParts.find((part) => part.type === "hour")?.value) * 60
    + Number(timeParts.find((part) => part.type === "minute")?.value);
  const openMinutes = Number(times[1]) * 60 + Number(times[2]);
  const closeMinutes = Number(times[3]) * 60 + Number(times[4]);
  return closeMinutes < openMinutes ? currentMinutes >= openMinutes || currentMinutes <= closeMinutes : currentMinutes >= openMinutes && currentMinutes <= closeMinutes;
}

function locationError(error: GeolocationPositionError) {
  if (error.code === error.PERMISSION_DENIED) return "Izin lokasi ditolak. Izinkan akses lokasi di pengaturan browser lalu coba lagi.";
  if (error.code === error.POSITION_UNAVAILABLE) return "Lokasi perangkat belum bisa ditemukan. Periksa GPS atau koneksi internet.";
  if (error.code === error.TIMEOUT) return "Pencarian lokasi terlalu lama. Coba lagi.";
  return "Lokasi belum bisa diakses. Coba lagi.";
}

function formatOpeningHours(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "Jam buka belum dicantumkan; konfirmasi langsung ke toko.";
  const rows = Object.entries(value as Record<string, unknown>).map(([day, hours]) => {
    if (typeof hours === "string") return `${day}: ${hours}`;
    if (hours && typeof hours === "object" && !Array.isArray(hours)) {
      const schedule = hours as Record<string, unknown>;
      if (schedule.open && schedule.close) return `${day}: ${String(schedule.open)}–${String(schedule.close)}`;
      if (schedule.closed) return `${day}: tutup`;
    }
    return "";
  }).filter(Boolean);
  return rows.length ? rows.join(" · ") : "Jam buka belum dicantumkan; konfirmasi langsung ke toko.";
}

export default function JasaCuciContent({ initialSearch }: {
  initialSearch: { lat: number | null; lng: number | null; location: string | null; radius: number };
}) {
  const activeLocationLabel = useRef(UNNES_LABEL);
  const detailRef = useRef<HTMLElement | null>(null);
  const [query, setQuery] = useState(initialSearch.location ?? UNNES_LABEL);
  const [radius, setRadius] = useState(initialSearch.radius);
  const [minimumRating, setMinimumRating] = useState(0);
  const [serviceFilter, setServiceFilter] = useState("");
  const [openOnly, setOpenOnly] = useState(false);
  const [sortBy, setSortBy] = useState("distance");
  const [coordinates, setCoordinates] = useState<{ lat: number; lng: number } | null>(null);
  const [partners, setPartners] = useState<NearbyPartner[]>([]);
  const [selectedPartner, setSelectedPartner] = useState<NearbyPartner | null>(null);
  const [places, setPlaces] = useState<PlaceResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchingPlace, setSearchingPlace] = useState(false);
  const [message, setMessage] = useState("Gunakan lokasi kamu untuk mencari mitra terdekat.");

  const searchNearby = useCallback(async (lat: number, lng: number, distance: number, placeName = "Lokasi kamu") => {
    setLoading(true);
    setMessage("");
    setSelectedPartner(null);
    activeLocationLabel.current = placeName;
    try {
      const params = new URLSearchParams({ lat: String(lat), lng: String(lng), radius: String(distance) });
      const response = await fetch(`/api/partners/nearby?${params}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Pencarian mitra gagal.");
      setCoordinates({ lat, lng });
      setPartners(result.partners ?? []);
      setQuery(placeName);
      setMessage(result.partners?.length ? (result.partners.some((partner: NearbyPartner) => !partner.verified)
        ? "Hasil area ini mencakup listing publik yang belum terverifikasi; titiknya masih perkiraan."
        : "Mitra terverifikasi diurutkan berdasarkan lokasi pencarian.")
        : "Belum ada mitra atau listing di area ini.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Pencarian mitra gagal. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }, []);

  const findPlaces = useCallback(async (value: string) => {
    const term = value.trim();
    if (term.length < 3) {
      setMessage("Ketik nama area minimal 3 karakter, misalnya Gunungpati UNNES.");
      return;
    }
    setSearchingPlace(true);
    setPlaces([]);
    setMessage("Mencari area…");
    try {
      const response = await fetch(`/api/geocode?q=${encodeURIComponent(term)}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Pencarian area gagal.");
      if (!result.places?.length) {
        setMessage("Area tidak ditemukan. Coba nama kecamatan, kampus, atau kota yang lebih lengkap.");
        return;
      }
      setPlaces(result.places);
      if (result.places.length === 1) {
        const place = result.places[0] as PlaceResult;
        setPlaces([]);
        void searchNearby(place.lat, place.lng, radius, place.name);
      } else {
        setMessage("Pilih area yang sesuai dari hasil pencarian.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Pencarian area gagal. Coba lagi.");
    } finally {
      setSearchingPlace(false);
    }
  }, [radius, searchNearby]);

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setMessage(`Browser ini tidak mendukung akses lokasi. Titik pencarian tetap di ${UNNES_LABEL}; kamu juga bisa mengetik area lain.`);
      return;
    }
    setMessage("Meminta lokasi perangkat… Pastikan izin lokasi di browser diizinkan.");
    navigator.geolocation.getCurrentPosition(
      (position) => void searchNearby(position.coords.latitude, position.coords.longitude, radius, "Lokasi kamu"),
      (error) => setMessage(`${locationError(error)} Kamu tetap bisa mencari area secara manual; titik pencarian saat ini ${query}.`),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (initialSearch.lat !== null && initialSearch.lng !== null) {
        void searchNearby(initialSearch.lat, initialSearch.lng, initialSearch.radius);
        return;
      }
      if (initialSearch.location) {
        void findPlaces(initialSearch.location);
        return;
      }
      void searchNearby(UNNES_CENTER.lat, UNNES_CENTER.lng, 25, UNNES_LABEL);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [findPlaces, initialSearch.lat, initialSearch.lng, initialSearch.location, initialSearch.radius, searchNearby]);

  useEffect(() => {
    if (selectedPartner) detailRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [selectedPartner]);

  const availableServices = Array.from(new Set(partners.flatMap((partner) => partner.services?.map(serviceLabel) ?? []))).sort();
  const visiblePartners = partners.filter((partner) => {
    const matchesRating = Number(partner.average_rating) >= minimumRating;
    const matchesService = !serviceFilter || partner.services?.some((service) => serviceLabel(service).toLowerCase() === serviceFilter.toLowerCase());
    const matchesOpen = !openOnly || isPartnerOpenNow(partner.opening_hours);
    return matchesRating && matchesService && matchesOpen;
  }).sort((a, b) => sortBy === "rating"
    ? Number(b.average_rating ?? -1) - Number(a.average_rating ?? -1)
    : sortBy === "price"
      ? (a.minimum_price ?? Infinity) - (b.minimum_price ?? Infinity)
      : a.distance_m - b.distance_m);
  const mapPlaces = visiblePartners as MapPlace[];
  const selectedPhone = selectedPartner?.phone?.replace(/\D/g, "") ?? "";
  const whatsappPhone = selectedPhone.startsWith("62") ? selectedPhone : `62${selectedPhone.replace(/^0/, "")}`;

  return <>
    <div className="sh-sub-crumb"><Link href="/">Beranda</Link> &nbsp;›&nbsp; Cari Jasa Cuci Sepatu</div>
    <div className="sh-sub-hero"><div><span className="sh-sub-pill">✦ MITRA &amp; LISTING AREA</span><h1>Cari Jasa Cuci Sepatu</h1><p>Temukan mitra terdekat, bandingkan layanan, harga, dan ulasan.</p></div><span className="sh-sub-pill">Titik awal: UNNES Sekaran</span></div>
    <form className="sh-catalog-toolbar" onSubmit={(event) => { event.preventDefault(); void findPlaces(query); }}><label className="sh-catalog-search"><span>⌕</span><input aria-label="Cari area atau alamat" placeholder="Contoh: Gunungpati UNNES" value={query} onChange={(event) => setQuery(event.target.value)} /></label><button className="sh-sort-select" type="submit" disabled={searchingPlace || loading}>{searchingPlace ? "Mencari area…" : "Cari area"}</button><button className="sh-sort-select" onClick={detectLocation} type="button" disabled={loading || searchingPlace}>{loading ? "Mencari lokasi…" : "◎  Gunakan lokasiku"}</button></form>
    <p style={{ fontSize: 10, color: "#8794a8", margin: "6px 0 0" }}>Pencarian area dan peta menggunakan <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" style={{ color: "#2864e8" }}>OpenStreetMap</a>.</p>
    <p role="status" aria-live="polite" style={{ minHeight: 20, color: message.includes("belum ada") || message.includes("ditolak") ? "#b45309" : "#64748b", fontSize: 12, margin: "8px 0 14px" }}>{message}</p>
    {places.length > 0 && <div style={{ display: "grid", gap: 8, margin: "0 0 16px", maxWidth: 760 }}>{places.map((place) => <button key={`${place.lat}-${place.lng}`} type="button" onClick={() => { setPlaces([]); void searchNearby(place.lat, place.lng, radius, place.name); }} style={{ textAlign: "left", padding: "12px 14px", border: "1px solid #dce6f7", borderRadius: 10, color: "#28466f", background: "white", cursor: "pointer", fontSize: 12 }}>{place.name}</button>)}</div>}
    <div className="sh-service-layout">
      <aside className="sh-page-card sh-filter-card"><h2>Filter Pencarian <button type="button" onClick={() => { setMinimumRating(0); setServiceFilter(""); setOpenOnly(false); setSortBy("distance"); }} className="sh-filter-reset">Reset</button></h2>
        <div className="sh-filter-group"><h3>Radius Jarak</h3><div className="sh-range-row"><span>1 km</span><b>Hingga {radius} km</b></div><input className="sh-range" type="range" min="1" max="35" value={radius} onChange={(event) => { const nextRadius = Number(event.target.value); setRadius(nextRadius); if (coordinates) void searchNearby(coordinates.lat, coordinates.lng, nextRadius, activeLocationLabel.current); }} aria-label="Radius pencarian dalam kilometer"/></div>
        <div className="sh-filter-group"><h3>Rating Minimum</h3>{[4.5, 4, 3].map((rating) => <label key={rating}><input type="radio" name="rating" checked={minimumRating === rating} onChange={() => setMinimumRating(rating)}/> ★ {rating} ke atas</label>)}</div>
        <div className="sh-filter-group"><h3>Layanan</h3><select className="sh-sort-select sh-filter-service" value={serviceFilter} onChange={(event) => setServiceFilter(event.target.value)}><option value="">Semua layanan</option>{availableServices.map((service) => <option key={service} value={service}>{service}</option>)}</select></div>
        <div className="sh-filter-group"><h3>Ketersediaan</h3><label><input type="checkbox" checked={openOnly} onChange={(event) => setOpenOnly(event.target.checked)}/> Buka sekarang</label></div>
      </aside>
      <section><div className="sh-results-top"><div><h2>{loading ? "Mencari mitra…" : `Menampilkan ${visiblePartners.length} lokasi cuci sepatu`}</h2><span>di sekitar {query}</span></div><select className="sh-sort-select" aria-label="Urutkan hasil" value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="distance">Jarak terdekat</option><option value="rating">Rating tertinggi</option><option value="price">Harga termurah</option></select></div>
        <div className="sh-service-list">{visiblePartners.map((partner, index) => <article className="sh-page-card sh-service-row" key={partner.id}><div className={`sh-service-thumb ${index % 2 ? "blue" : "mint"}`}><span className="sh-shop-monogram">{partner.business_name.split(" ").map((part) => part[0]).slice(0,2).join("").toUpperCase()}</span></div><div className="sh-service-info"><h3>{partner.business_name} {partner.verified && <span className="sh-verified-mark">✓</span>}</h3><p>{partner.full_address}</p><div className="sh-service-score">{partner.average_rating === null ? <span>Belum ada rating</span> : <><b>★ {Number(partner.average_rating).toFixed(1)}</b> ({Number(partner.review_count).toLocaleString("id-ID")})</>} &nbsp;·&nbsp; {partner.distance_m < 1000 ? `${Math.round(partner.distance_m)} m` : `${(partner.distance_m / 1000).toFixed(1).replace(".", ",")} km`}{partner.approximate_location && <span> · titik perkiraan</span>}</div><div className="sh-service-tags">{partner.verified ? <span>Mitra terverifikasi</span> : <span>Listing publik · belum terverifikasi</span>}</div></div><div className="sh-service-price"><small>{partner.verified ? "Mulai dari" : "Info harga"}</small><strong>{partner.minimum_price === null ? (partner.verified ? "Belum ada layanan" : "Hubungi toko") : `Rp${partner.minimum_price.toLocaleString("id-ID")}`}</strong><button className="sh-partner-detail-button" type="button" aria-expanded={selectedPartner?.id === partner.id} aria-controls="partner-detail" onClick={() => setSelectedPartner(partner)}>Lihat deskripsi →</button></div></article>)}</div>
        {selectedPartner && <article id="partner-detail" ref={detailRef} className="sh-page-card sh-partner-detail" aria-live="polite">
        <div className="sh-partner-detail-map"><NearbyMap places={[selectedPartner]} center={{ lat: selectedPartner.latitude, lng: selectedPartner.longitude }}/></div>
          <div className="sh-partner-detail-content"><div className="sh-partner-detail-heading"><div><span className="sh-sub-pill">{selectedPartner.verified ? "MITRA TERVERIFIKASI" : "LISTING PUBLIK · BELUM TERVERIFIKASI"}</span><h2>{selectedPartner.business_name}</h2></div><button type="button" aria-label="Tutup deskripsi toko" onClick={() => setSelectedPartner(null)}>✕</button></div>
            <p>{selectedPartner.description || "Informasi toko dan layanan yang dicantumkan mitra."}</p>
            <div className="sh-partner-detail-fact"><b>Alamat</b><span>{selectedPartner.full_address}{selectedPartner.approximate_location ? " — titik peta perkiraan, mohon konfirmasi alamat ke toko." : "."}</span></div>
            <div className="sh-partner-detail-fact"><b>Jarak</b><span>{selectedPartner.distance_m < 1000 ? `${Math.round(selectedPartner.distance_m)} m` : `${(selectedPartner.distance_m / 1000).toFixed(1).replace(".", ",")} km`} dari {query}</span></div>
            <div className="sh-partner-detail-fact"><b>Jam operasional</b><span>{formatOpeningHours(selectedPartner.opening_hours)}</span></div>
            {(selectedPartner.phone || selectedPartner.social_url) && <div className="sh-partner-detail-fact"><b>Kontak publik</b><span>{selectedPartner.phone && <>{selectedPartner.phone} </>}{selectedPartner.social_url && <a href={selectedPartner.social_url} target="_blank" rel="noreferrer" style={{ color: "#2864e8" }}>{selectedPartner.social_label || "Media sosial toko"}</a>}</span></div>}
            <div className="sh-partner-detail-fact"><b>Layanan</b><span>{selectedPartner.services?.length ? selectedPartner.services.map((service) => typeof service === "string" ? service : `${service.name} — Rp${service.price_per_pair.toLocaleString("id-ID")}`).join(", ") : "Hubungi toko untuk menanyakan layanan dan harga."}</span></div>
            <p className="sh-partner-detail-note">{selectedPartner.info_note || "Informasi profil dari pemilik mitra."}</p>
            <div className="sh-partner-detail-actions">{selectedPhone && <a href={`https://wa.me/${whatsappPhone}`} target="_blank" rel="noreferrer">Chat WhatsApp</a>}<a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(selectedPartner.full_address)}`} target="_blank" rel="noreferrer">Navigasi ke toko</a>{selectedPartner.source_url && <a href={selectedPartner.source_url} target="_blank" rel="noreferrer">Sumber info</a>}</div>
          </div>
        </article>}
        {!loading && visiblePartners.length === 0 && <div className="sh-page-card sh-empty-hint">{partners.length === 0 ? "Belum ada mitra atau listing di area ini. Coba perbesar radius atau cari area lain." : "Tidak ada lokasi yang cocok dengan filter. Ubah filter untuk melihat hasil lainnya."}</div>}
      </section>
      <aside className="sh-page-card sh-map-panel"><div className="sh-map-caption">Peta {query} · radius {radius} km</div><NearbyMap places={mapPlaces} center={coordinates ?? UNNES_CENTER}/><p className="sh-map-note">Klik pin untuk melihat nama dan alamat. © OpenStreetMap.</p></aside>
    </div>
  </>;
}
