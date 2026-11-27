"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

export async function addProductToCart(_previous: { error?: string; success?: string }, formData: FormData): Promise<{ error?: string; success?: string }> {
  const { user } = await requireRole("customer");
  const parsed = z.string().uuid().safeParse(formData.get("productId"));
  if (!parsed.success) return { error: "Produk tidak valid." };
  const supabase = await createClient();
  const { data: product } = await supabase.from("products").select("id,stock,is_active").eq("id", parsed.data).maybeSingle();
  if (!product?.is_active || product.stock < 1) return { error: "Produk sedang habis atau tidak tersedia." };
  const { data: existing } = await supabase.from("cart_items").select("id,quantity").eq("user_id", user.id).eq("product_id", parsed.data).maybeSingle();
  if (existing && existing.quantity >= product.stock) return { error: "Jumlah di keranjang sudah mencapai stok yang tersedia." };
  const { error } = await supabase.from("cart_items").upsert({
    user_id: user.id,
    product_id: parsed.data,
    quantity: Math.min((existing?.quantity ?? 0) + 1, 99),
    updated_at: new Date().toISOString(),
  }, { onConflict: "user_id,product_id" });
  if (error) return { error: "Produk belum dapat ditambahkan. Coba muat ulang halaman." };
  revalidatePath("/toko-alat");
  revalidatePath("/toko-alat/checkout");
  return { success: "Produk berhasil ditambahkan ke keranjang." };
}

export async function changeCartQuantity(formData: FormData) {
  const { user } = await requireRole("customer");
  const parsed = z.object({ productId: z.string().uuid(), change: z.coerce.number().int().min(-1).max(1) }).safeParse({
    productId: formData.get("productId"), change: formData.get("change"),
  });
  if (!parsed.success || parsed.data.change === 0) return;
  const supabase = await createClient();
  const { data: item } = await supabase.from("cart_items").select("id,quantity,products(stock,is_active)").eq("user_id", user.id).eq("product_id", parsed.data.productId).maybeSingle();
  if (!item) return;
  const product = Array.isArray(item.products) ? item.products[0] : item.products;
  const nextQuantity = item.quantity + parsed.data.change;
  if (nextQuantity <= 0) {
    await supabase.from("cart_items").delete().eq("id", item.id).eq("user_id", user.id);
  } else if (product?.is_active && nextQuantity <= product.stock) {
    await supabase.from("cart_items").update({ quantity: nextQuantity }).eq("id", item.id).eq("user_id", user.id);
  }
  revalidatePath("/toko-alat");
  revalidatePath("/toko-alat/checkout");
}

export async function checkoutProductCart(_previous: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const { user } = await requireRole("customer");
  const parsed = z.object({
    recipient_name: z.string().trim().min(2, "Nama penerima minimal 2 karakter.").max(100),
    phone: z.string().trim().min(6, "Nomor HP belum valid.").max(24),
    full_address: z.string().trim().min(10, "Alamat lengkap minimal 10 karakter.").max(500),
  }).safeParse({
    recipient_name: formData.get("recipient_name"),
    phone: formData.get("phone"),
    full_address: formData.get("full_address"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Periksa alamat pengiriman." };

  const supabase = await createClient();
  const { data: address, error: addressError } = await supabase.from("addresses").insert({
    user_id: user.id,
    label: "Pengiriman Toko",
    recipient_name: parsed.data.recipient_name,
    phone: parsed.data.phone,
    full_address: parsed.data.full_address,
    is_default: false,
  }).select("id").single();
  if (addressError || !address) return { error: "Alamat belum dapat disimpan. Coba periksa kembali data akun." };

  const { data: orderId, error } = await supabase.rpc("checkout_product_cart", { target_address_id: address.id });
  if (error || !orderId) return { error: error?.message?.includes("Stok") ? error.message : "Pesanan belum dapat dibuat. Pastikan migrasi checkout sudah diterapkan, keranjang tidak kosong, dan stok tersedia." };

  revalidatePath("/toko-alat");
  revalidatePath("/toko-alat/checkout");
  revalidatePath("/pesanan-saya");
  redirect(`/pesanan-saya?checkout=${orderId}`);
}
