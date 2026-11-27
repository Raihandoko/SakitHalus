"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

const idSchema = z.string().uuid("ID tidak valid.");

export async function reviewPartner(formData: FormData) {
  await requireRole("admin");
  const parsed = z.object({
    partnerId: idSchema,
    status: z.enum(["verified", "rejected", "suspended"]),
  }).safeParse({ partnerId: formData.get("partnerId"), status: formData.get("status") });
  if (!parsed.success) throw new Error("Data verifikasi mitra tidak valid.");

  const supabase = await createClient();
  const { error } = await supabase.from("partners").update({ status: parsed.data.status }).eq("id", parsed.data.partnerId);
  if (error) throw new Error("Status mitra belum dapat diperbarui.");
  revalidatePath("/admin");
}

const productSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(160),
  category_id: z.union([z.literal(""), z.string().uuid()]).transform((value) => value || null),
  description: z.string().trim().max(4000),
  price: z.coerce.number().int().min(0).max(100_000_000),
  stock: z.coerce.number().int().min(0).max(100_000),
  weight_grams: z.coerce.number().int().min(0).max(100_000),
  photo_url: z.union([z.literal(""), z.string().url().max(2048)]).transform((value) => value || null),
  is_active: z.boolean(),
});

function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 140);
}

export async function saveProduct(formData: FormData) {
  await requireRole("admin");
  const rawId = String(formData.get("id") ?? "");
  const parsed = productSchema.safeParse({
    id: rawId || undefined,
    name: formData.get("name"),
    category_id: formData.get("category_id") ?? "",
    description: formData.get("description") ?? "",
    price: formData.get("price"),
    stock: formData.get("stock"),
    weight_grams: formData.get("weight_grams") ?? "0",
    photo_url: formData.get("photo_url") ?? "",
    is_active: formData.get("is_active") === "on",
  });
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Data produk tidak valid.");

  const supabase = await createClient();
  const { id, ...values } = parsed.data;
  if (id) {
    const { error } = await supabase.from("products").update({ ...values, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) throw new Error("Produk belum dapat diperbarui.");
  } else {
    const baseSlug = slugify(values.name) || crypto.randomUUID();
    const { error } = await supabase.from("products").insert({ ...values, slug: `${baseSlug}-${crypto.randomUUID().slice(0, 8)}` });
    if (error) throw new Error("Produk belum dapat ditambahkan. Periksa kategori dan koneksi database.");
  }
  revalidatePath("/admin");
  revalidatePath("/toko-alat");
}

export async function createProductCategory(formData: FormData) {
  await requireRole("admin");
  const parsed = z.string().trim().min(2).max(80).safeParse(formData.get("name"));
  if (!parsed.success) throw new Error("Nama kategori harus 2–80 karakter.");
  const supabase = await createClient();
  const slug = slugify(parsed.data);
  const { error } = await supabase.from("product_categories").insert({ name: parsed.data, slug });
  if (error) throw new Error("Kategori gagal dibuat. Nama kategori mungkin sudah dipakai.");
  revalidatePath("/admin");
}

export async function updateProductOrder(formData: FormData) {
  await requireRole("admin");
  const parsed = z.object({
    orderId: idSchema,
    status: z.enum(["pending_payment", "paid", "packing", "shipped", "completed", "cancelled"]),
    tracking_number: z.string().trim().max(100),
    shipping_cost: z.coerce.number().int().min(0).max(10_000_000),
    shipping_confirmed: z.boolean(),
  }).safeParse({
    orderId: formData.get("orderId"), status: formData.get("status"),
    tracking_number: formData.get("tracking_number") ?? "", shipping_cost: formData.get("shipping_cost") ?? 0,
    shipping_confirmed: formData.get("shipping_confirmed") === "on",
  });
  if (!parsed.success) throw new Error("Periksa kembali status dan ongkos kirim.");
  const supabase = await createClient();
  const { error } = await supabase.from("product_orders").update({
    status: parsed.data.status,
    tracking_number: parsed.data.tracking_number || null,
    shipping_cost: parsed.data.shipping_cost,
    shipping_confirmed: parsed.data.shipping_confirmed,
  }).eq("id", parsed.data.orderId);
  if (error) throw new Error("Pesanan produk belum dapat diperbarui.");
  revalidatePath("/admin");
  revalidatePath("/pesanan-saya");
}

export async function updateServiceOrder(formData: FormData) {
  await requireRole("admin");
  const parsed = z.object({
    orderId: idSchema,
    status: z.enum(["awaiting_confirmation", "accepted", "washing", "finished", "ready_for_pickup", "delivered", "cancelled"]),
  }).safeParse({ orderId: formData.get("orderId"), status: formData.get("status") });
  if (!parsed.success) throw new Error("Data status jasa tidak valid.");
  const supabase = await createClient();
  const { error } = await supabase.from("service_orders").update({ status: parsed.data.status }).eq("id", parsed.data.orderId);
  if (error) throw new Error("Status pesanan jasa belum dapat diperbarui.");
  revalidatePath("/admin");
  revalidatePath("/pesanan-saya");
}
