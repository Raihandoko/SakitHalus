import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { semarangShoeCareDirectory } from "@/lib/semarang-shoe-care-directory";

const querySchema = z.object({
  lat: z.coerce.number().finite().min(-90).max(90),
  lng: z.coerce.number().finite().min(-180).max(180),
  radius: z.coerce.number().int().min(1).max(100).default(5),
});

type NearbyPartner = {
  id: string;
  business_name: string;
  full_address: string;
  latitude: number;
  longitude: number;
  distance_m: number;
  average_rating: number | null;
  review_count: number;
};

export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) {
    return NextResponse.json({ error: "Koordinat lokasi tidak valid." }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const { lat, lng, radius } = parsed.data;
    const { data, error } = await supabase.rpc("nearby_partners", {
      user_lat: lat,
      user_lng: lng,
      max_distance_m: radius * 1000,
    });

    if (error) {
      console.error("Nearby partner search failed:", error.message);
      return NextResponse.json({ error: "Pencarian mitra belum dapat dilakukan. Coba lagi." }, { status: 500 });
    }

    const partners = (data ?? []) as NearbyPartner[];
    const ids = partners.map((partner) => partner.id);
    const minimumPrices: Record<string, number> = {};
    let partnerDetails: Record<string, { description: string | null; phone: string | null; opening_hours: unknown }> = {};
    const partnerServices: Record<string, Array<{ name: string; price_per_pair: number }>> = {};

    if (ids.length > 0) {
      const { data: services, error: servicesError } = await supabase
        .from("services")
        .select("partner_id, name, price_per_pair")
        .in("partner_id", ids)
        .eq("is_active", true);

      if (!servicesError) {
        for (const service of services ?? []) {
          minimumPrices[service.partner_id] = Math.min(minimumPrices[service.partner_id] ?? Infinity, service.price_per_pair);
          partnerServices[service.partner_id] ??= [];
          partnerServices[service.partner_id].push({ name: service.name, price_per_pair: service.price_per_pair });
        }
      }

      const { data: profiles, error: profilesError } = await supabase
        .from("partners")
        .select("id, description, phone, opening_hours")
        .in("id", ids);
      if (!profilesError) {
        partnerDetails = (profiles ?? []).reduce<typeof partnerDetails>((details, profile) => {
          details[profile.id] = { description: profile.description, phone: profile.phone, opening_hours: profile.opening_hours };
          return details;
        }, {});
      }
    }

    const verifiedPartners = partners.map((partner) => ({
      ...partner,
      ...partnerDetails[partner.id],
      services: partnerServices[partner.id] ?? [],
      minimum_price: minimumPrices[partner.id] ?? null,
      verified: true,
      approximate_location: false,
      info_note: "Profil usaha dari mitra SikatHalus.",
    }));

    const directoryListings = semarangShoeCareDirectory
      .map((place) => {
        const latitudeDelta = (place.latitude - lat) * Math.PI / 180;
        const longitudeDelta = (place.longitude - lng) * Math.PI / 180;
        const fromLatitude = lat * Math.PI / 180;
        const haversine = Math.sin(latitudeDelta / 2) ** 2
          + Math.cos(fromLatitude) * Math.cos(place.latitude * Math.PI / 180) * Math.sin(longitudeDelta / 2) ** 2;
        const distance_m = 6371000 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
        return { ...place, distance_m };
      })
      .filter((place) => place.distance_m <= radius * 1000)
      .map((place) => ({
        id: place.id,
        business_name: place.business_name,
        full_address: place.full_address,
        latitude: place.latitude,
        longitude: place.longitude,
        distance_m: place.distance_m,
        average_rating: place.average_rating,
        review_count: place.review_count,
        minimum_price: place.minimum_price,
        description: place.description,
        phone: place.phone,
        social_url: place.social_url,
        social_label: place.social_label,
        opening_hours: place.opening_hours,
        services: place.services,
        info_note: place.info_note,
        verified: place.verified,
        approximate_location: place.approximate_location,
        source_url: place.source_url,
      }));

    return NextResponse.json({
      partners: [...verifiedPartners, ...directoryListings].sort((a, b) => a.distance_m - b.distance_m),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Konfigurasi pencarian belum siap. Periksa koneksi Supabase." }, { status: 500 });
  }
}
