import { createHash, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const notificationSchema = z.object({
  order_id: z.string().min(1).max(50),
  status_code: z.string(),
  gross_amount: z.string(),
  signature_key: z.string().regex(/^[a-f0-9]{128}$/i),
  transaction_status: z.string(),
  fraud_status: z.string().optional(),
});

function equalHex(left: string, right: string) {
  const leftBuffer = Buffer.from(left, "hex");
  const rightBuffer = Buffer.from(right, "hex");
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export async function POST(request: NextRequest) {
  const parsed = notificationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Notifikasi tidak valid." }, { status: 400 });
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) return NextResponse.json({ error: "Midtrans belum dikonfigurasi." }, { status: 503 });

  const notification = parsed.data;
  const expected = createHash("sha512")
    .update(`${notification.order_id}${notification.status_code}${notification.gross_amount}${serverKey}`)
    .digest("hex");
  if (!equalHex(expected, notification.signature_key)) {
    return NextResponse.json({ error: "Tanda tangan notifikasi tidak cocok." }, { status: 403 });
  }

  try {
    const supabase = createAdminClient();
    const { data: payment, error: paymentError } = await supabase
      .from("payments")
      .select("id,order_type,product_order_id,amount,status")
      .eq("gateway_reference", notification.order_id)
      .maybeSingle();
    if (paymentError || !payment || payment.order_type !== "product" || !payment.product_order_id) {
      return NextResponse.json({ error: "Pembayaran tidak ditemukan." }, { status: 404 });
    }
    const notifiedAmount = Number(notification.gross_amount);
    if (!Number.isFinite(notifiedAmount) || Math.round(notifiedAmount) !== payment.amount) {
      return NextResponse.json({ error: "Nominal notifikasi tidak cocok dengan pesanan." }, { status: 409 });
    }

    let nextStatus: "pending" | "paid" | "failed" | "refunded" | null = null;
    if (notification.transaction_status === "settlement"
      || (notification.transaction_status === "capture" && (!notification.fraud_status || notification.fraud_status === "accept"))) {
      if (notification.status_code !== "200") return NextResponse.json({ error: "Status transaksi sukses tidak valid." }, { status: 409 });
      nextStatus = "paid";
    } else if (notification.transaction_status === "pending") nextStatus = "pending";
    else if (["deny", "cancel", "expire"].includes(notification.transaction_status)) nextStatus = "failed";
    else if (["refund", "partial_refund"].includes(notification.transaction_status)) nextStatus = "refunded";
    if (!nextStatus) return NextResponse.json({ received: true });

    // Ignore delayed pending/failure notifications after a successful payment.
    if (payment.status === "paid" && nextStatus !== "refunded") return NextResponse.json({ received: true });
    const { error: updatePaymentError } = await supabase.from("payments").update({
      status: nextStatus,
      paid_at: nextStatus === "paid" ? new Date().toISOString() : null,
    }).eq("id", payment.id);
    if (updatePaymentError) throw updatePaymentError;

    if (nextStatus === "paid") {
      const { error: updateOrderError } = await supabase.from("product_orders")
        .update({ status: "paid" })
        .eq("id", payment.product_order_id)
        .eq("status", "pending_payment");
      if (updateOrderError) throw updateOrderError;
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Midtrans notification processing failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "Notifikasi pembayaran belum tersimpan." }, { status: 500 });
  }
}
