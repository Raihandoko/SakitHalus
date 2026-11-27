"use client";

import { useState } from "react";

export function PayOrderButton({ orderId }: { orderId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function pay() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/payments/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Pembayaran belum dapat dibuka.");
      if (typeof result.redirectUrl !== "string") throw new Error("Tautan pembayaran tidak tersedia.");
      window.location.assign(result.redirectUrl);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Pembayaran belum dapat dibuka.");
      setBusy(false);
    }
  }

  return <div className="mt-3"><button type="button" onClick={pay} disabled={busy} className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-extrabold text-white disabled:opacity-60">{busy ? "Membuka pembayaran…" : "Bayar dengan Midtrans"}</button>{error && <p role="alert" className="mt-2 text-xs font-semibold text-rose-700">{error}</p>}</div>;
}
