import { SiteFooter, SiteHeader } from "@/components/site-header";
import { requireAuthenticated } from "@/lib/auth/require-authenticated";
import JasaCuciContent from "./jasa-cuci-content";
import "../secondary.css";
import "../site-overrides.css";
import "../extra-overrides.css";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function JasaCuciPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") query.set(key, value);
    else if (Array.isArray(value)) value.forEach((item) => query.append(key, item));
  }
  await requireAuthenticated(`/jasa-cuci${query.size ? `?${query.toString()}` : ""}`);
  const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;
  const lat = Number(first(params.lat));
  const lng = Number(first(params.lng));
  const radiusParam = Number(first(params.radius));
  const initialSearch = Number.isFinite(lat) && Number.isFinite(lng)
    ? { lat, lng, location: null, radius: Number.isInteger(radiusParam) && radiusParam >= 1 && radiusParam <= 35 ? radiusParam : 25 }
    : { lat: null, lng: null, location: first(params.lokasi) ?? null, radius: 25 };

  return <main className="sh-sub-page"><SiteHeader active="/jasa-cuci" showBack={false}/><div className="sh-sub-content">
    <JasaCuciContent initialSearch={initialSearch} />
  </div><SiteFooter/></main>;
}
