"use client";

import { useEffect, useRef, useState } from "react";

export type MapPlace = {
  id: string;
  business_name: string;
  full_address: string;
  latitude: number;
  longitude: number;
  distance_m: number;
  average_rating: number | null;
  verified: boolean;
};

type LeafletMap = {
  setView(point: [number, number], zoom: number): LeafletMap;
  fitBounds(bounds: unknown, options?: { padding: [number, number] }): LeafletMap;
  invalidateSize(): void;
  remove(): void;
};
type LeafletMarker = {
  addTo(map: LeafletMap | LeafletLayerGroup): LeafletMarker;
  bindPopup(content: string): LeafletMarker;
};
type LeafletLayer = { addTo(map: LeafletMap): LeafletLayer };
type LeafletLayerGroup = { addTo(map: LeafletMap): LeafletLayerGroup; clearLayers(): void };
type LeafletApi = {
  map(element: HTMLElement, options?: Record<string, unknown>): LeafletMap;
  tileLayer(url: string, options: Record<string, unknown>): LeafletLayer;
  marker(point: [number, number], options?: Record<string, unknown>): LeafletMarker;
  circleMarker(point: [number, number], options: Record<string, unknown>): LeafletMarker;
  layerGroup(): LeafletLayerGroup;
  divIcon(options: Record<string, unknown>): unknown;
  latLngBounds(points: [number, number][]): unknown;
};

declare global {
  interface Window { L?: LeafletApi }
}

const leafletCss = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
const leafletScript = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
let leafletLoading: Promise<void> | null = null;

function loadLeaflet() {
  if (window.L) return Promise.resolve();
  if (leafletLoading) return leafletLoading;

  leafletLoading = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${leafletScript}"]`);
    const script = existing ?? document.createElement("script");
    script.addEventListener("load", () => window.L ? resolve() : reject(new Error("Leaflet gagal diinisialisasi.")), { once: true });
    script.addEventListener("error", () => reject(new Error("Leaflet gagal dimuat.")), { once: true });
    if (!existing) {
      script.src = leafletScript;
      script.async = true;
      document.body.appendChild(script);
    }
  }).catch((error: unknown) => {
    leafletLoading = null;
    throw error;
  });
  return leafletLoading;
}

function escapePopup(text: string) {
  return text.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);
}

export function NearbyMap({
  places,
  center,
}: {
  places: MapPlace[];
  center: { lat: number; lng: number };
}) {
  const elementRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markersRef = useRef<LeafletLayerGroup | null>(null);
  const [ready, setReady] = useState(false);
  const [mapError, setMapError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let map: LeafletMap | null = null;
    const css = document.querySelector<HTMLLinkElement>(`link[href="${leafletCss}"]`) ?? document.createElement("link");
    css.rel = "stylesheet";
    css.href = leafletCss;
    if (!css.parentElement) document.head.appendChild(css);

    const initialize = () => {
      if (cancelled || !elementRef.current || !window.L) return;
      map = window.L.map(elementRef.current, { scrollWheelZoom: false }).setView([center.lat, center.lng], 13);
      window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      mapRef.current = map;
      markersRef.current = window.L.layerGroup().addTo(map);
      setReady(true);
    };

    void loadLeaflet().then(initialize).catch(() => {
      if (!cancelled) setMapError(true);
    });

    return () => {
      cancelled = true;
      setReady(false);
      map?.remove();
      mapRef.current = null;
      markersRef.current = null;
    };
    // Initialize the Leaflet instance once; later center changes update it below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const leaflet = window.L;
    const map = mapRef.current;
    const markers = markersRef.current;
    if (!ready || !leaflet || !map || !markers) return;

    markers.clearLayers();
    map.setView([center.lat, center.lng], 13);
    const pinIcon = leaflet.divIcon({
      className: "sh-leaflet-pin",
      html: '<span aria-hidden="true"></span>',
      iconSize: [28, 36],
      iconAnchor: [14, 34],
    });
    const points: [number, number][] = [[center.lat, center.lng]];
    for (const place of places) {
      points.push([place.latitude, place.longitude]);
      const popup = `<strong>${escapePopup(place.business_name)}</strong><br>${escapePopup(place.full_address)}<br>${place.distance_m < 1000 ? `${Math.round(place.distance_m)} m` : `${(place.distance_m / 1000).toFixed(1)} km`} dari lokasi pencarian${place.verified ? "<br>Mitra terverifikasi" : "<br>Listing publik · belum terverifikasi"}`;
      leaflet.marker([place.latitude, place.longitude], { icon: pinIcon }).addTo(markers).bindPopup(popup);
    }
    leaflet.circleMarker([center.lat, center.lng], {
      radius: 8,
      color: "#ffffff",
      weight: 3,
      fillColor: "#2864e8",
      fillOpacity: 1,
    }).addTo(markers).bindPopup("Titik awal pencarian");
    if (points.length > 1) map.fitBounds(leaflet.latLngBounds(points), { padding: [24, 24] });
    window.setTimeout(() => map.invalidateSize(), 80);
  }, [center, places, ready]);

  return <div className="sh-leaflet-map" ref={elementRef} aria-label="Peta mitra cuci sepatu" role="application">{mapError && <span className="p-3 text-xs text-slate-600">Peta gagal dimuat. Coba muat ulang halaman.</span>}</div>;
}
