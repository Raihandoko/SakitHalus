"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAuthenticated } from "@/lib/auth/require-authenticated";
import { createClient } from "@/lib/supabase/server";

export type ProfileFormState = { error?: string; success?: string };

const profileSchema = z.object({
  full_name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(100, "Nama maksimal 100 karakter."),
  phone: z.string().trim().max(24, "Nomor telepon terlalu panjang.").transform((value) => value || null)
    .refine((value) => value === null || value.length >= 6, "Nomor telepon minimal 6 karakter."),
});

export async function updateAccountProfile(_state: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const user = await requireAuthenticated("/account");
  const parsed = profileSchema.safeParse({
    full_name: formData.get("full_name"),
    phone: formData.get("phone"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Periksa kembali data profil." };

  const supabase = await createClient();
  const { error } = await supabase.from("users").update({
    full_name: parsed.data.full_name,
    phone: parsed.data.phone,
    updated_at: new Date().toISOString(),
  }).eq("id", user.id);
  if (error) {
    console.error("Profile update failed:", error.message);
    return { error: "Profil belum berhasil disimpan. Coba lagi." };
  }

  revalidatePath("/account");
  revalidatePath("/");
  return { success: "Profil berhasil diperbarui." };
}
