import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

const bodySchema = z.object({ orderId: z.string().uuid() });

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") && request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 403 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Pesanan tidak valid." }, { status: 400 });
  const { user } = await requireRole("customer");

  try {
    const serverKey = process.env.MIDTRANS_SERVER_KEY;
    if (!serverKey) return NextResponse.json({ error: "Pembayaran online belum dikonfigurasi. Hubungi admin." }, { status: 503 });
    const supabase = await createClient();
    const { data: order, error: orderError } = await supabase
      .from("product_orders")
      .select("id,customer_id,status,total_amount,shipping_confirmed,addresses(recipient_name,phone,full_address)")
      .eq("id", parsed.data.orderId)
      .eq("customer_id", user.id)
      .maybeSingle();
    if (orderError || !order) return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
    if (order.status !== "pending_payment") return NextResponse.json({ error: "Pesanan ini tidak lagi menunggu pembayaran." }, { status: 409 });
    if (!order.shipping_confirmed) return NextResponse.json({ error: "Admin perlu memastikan ongkos kirim sebelum pembayaran." }, { status: 409 });
    if (!Number.isInteger(order.total_amount) || order.total_amount < 1) return NextResponse.json({ error: "Total pesanan belum valid." }, { status: 400 });

    const { data: items, error: itemsError } = await supabase
      .from("product_order_items")
      .select("product_id,product_name,quantity,unit_price,line_total")
      .eq("product_order_id", order.id);
    if (itemsError || !items?.length) return NextResponse.json({ error: "Rincian pesanan tidak tersedia." }, { status: 400 });

    const orderReference = `SH-${order.id.replaceAll("-", "")}-${Date.now().toString(36)}`;
    const itemDetails = items.map((item) => ({
      id: item.product_id.slice(0, 50),
      name: item.product_name.slice(0, 50),
      price: item.unit_price,
      quantity: item.quantity,
    }));
    const shippingCost = Math.max(0, order.total_amount - items.reduce((sum, item) => sum + item.line_total, 0));
    if (shippingCost > 0) itemDetails.push({ id: "shipping", name: "Ongkos kirim", price: shippingCost, quantity: 1 });
    const address = Array.isArray(order.addresses) ? order.addresses[0] : order.addresses;
    const { data: profile } = await supabase.from("users").select("full_name,phone").eq("id", user.id).maybeSingle();
    const configuredBase = process.env.MIDTRANS_API_BASE_URL || "https://app.sandbox.midtrans.com";
    let apiBase: URL;
    try { apiBase = new URL(configuredBase); } catch { return NextResponse.json({ error: "Alamat API Midtrans tidak valid." }, { status: 500 }); }
    const sandboxOrigin = "https://app.sandbox.midtrans.com";
    const productionOrigin = "https://app.midtrans.com";
    const paymentOrigin = apiBase.origin;
    const isSandbox = paymentOrigin === sandboxOrigin;
    if (apiBase.protocol !== "https:" || (!isSandbox && paymentOrigin !== productionOrigin)) {
      return NextResponse.json({ error: "Alamat API harus menggunakan endpoint resmi Midtrans sandbox atau production." }, { status: 500 });
    }
    const expectedKeyPrefix = isSandbox ? "SB-Mid-server-" : "Mid-server-";
    if (!serverKey.startsWith(expectedKeyPrefix)) {
      return NextResponse.json({ error: isSandbox ? "Server Key tidak cocok dengan endpoint sandbox." : "Server Key tidak cocok dengan endpoint production." }, { status: 503 });
    }

    const midtransResponse = await fetch(new URL("/snap/v1/transactions", apiBase), {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`,
      },
      body: JSON.stringify({
        transaction_details: { order_id: orderReference, gross_amount: order.total_amount },
        item_details: itemDetails,
        customer_details: {
          first_name: address?.recipient_name || profile?.full_name || "Pelanggan SikatHalus",
          email: user.email,
          phone: address?.phone || profile?.phone || "",
          shipping_address: address ? { first_name: address.recipient_name, phone: address.phone, address: address.full_address, country_code: "IDN" } : undefined,
        },
        callbacks: { finish: `${process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin}/pesanan-saya` },
      }),
      cache: "no-store",
    });
    const snap = await midtransResponse.json().catch(() => null) as { redirect_url?: string; error_messages?: string[] } | null;
    if (!midtransResponse.ok || !snap?.redirect_url) {
      console.error("Midtrans Snap creation failed with status", midtransResponse.status);
      return NextResponse.json({ error: "Sesi pembayaran belum dapat dibuat. Coba lagi atau hubungi admin." }, { status: 502 });
    }
    if (new URL(snap.redirect_url).origin !== paymentOrigin) {
      return NextResponse.json({ error: "Alamat pembayaran dari Midtrans tidak valid." }, { status: 502 });
    }

    const { error: paymentError } = await supabase.from("payments").insert({
      order_type: "product",
      product_order_id: order.id,
      method: "midtrans",
      amount: order.total_amount,
      status: "pending",
      gateway_reference: orderReference,
    });
    if (paymentError) {
      console.error("Payment record insert failed:", paymentError.message);
      return NextResponse.json({ error: "Sesi pembayaran dibuat, tetapi pencatatan transaksi gagal. Hubungi admin sebelum mencoba lagi." }, { status: 500 });
    }

    return NextResponse.json({ redirectUrl: snap.redirect_url });
  } catch (error) {
    console.error("Product checkout payment failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "Checkout pembayaran belum dapat diproses. Coba lagi." }, { status: 500 });
  }
}
