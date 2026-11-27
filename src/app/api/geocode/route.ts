import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const querySchema = z.string().trim().min(3).max(120);
let lastNominatimRequestAt = 0;

export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse(request.nextUrl.searchParams.get("q"));
  if (!parsed.success) {
    return NextResponse.json({ error: "Masukkan nama area minimal 3 karakter." }, { status: 400 });
  }

  try {
    const now = Date.now();
    if (now - lastNominatimRequestAt < 1000) {
      return NextResponse.json({ error: "Tunggu sebentar sebelum mencari area lagi." }, { status: 429 });
    }
    lastNominatimRequestAt = now;

    const params = new URLSearchParams({
      q: `${parsed.data}, Indonesia`,
      format: "jsonv2",
      limit: "5",
      countrycodes: "id",
      "accept-language": "id",
    });
    const geocodingBaseUrl = (process.env.GEOCODING_BASE_URL || "https://nominatim.openstreetmap.org").replace(/\/$/, "");
    const response = await fetch(`${geocodingBaseUrl}/search?${params}`, {
      headers: { "User-Agent": "SikatHalus/0.1 (area search)" },
      next: { revalidate: 3600 },
    });

    if (!response.ok) {
      return NextResponse.json({ error: "Pencarian area sedang bermasalah. Coba lagi sebentar." }, { status: 502 });
    }

    const results = await response.json();
    return NextResponse.json({
      places: Array.isArray(results) ? results.map((place: { lat: string; lon: string; display_name: string }) => ({
        lat: Number(place.lat), lng: Number(place.lon), name: place.display_name,
      })).filter((place: { lat: number; lng: number; name: string }) => Number.isFinite(place.lat) && Number.isFinite(place.lng) && place.name) : [],
    }, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch {
    return NextResponse.json({ error: "Tidak dapat menghubungi layanan pencarian area." }, { status: 502 });
  }
}
