"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { roleHome, type AppRole } from "@/lib/auth/roles";

export type AuthState = { error?: string; success?: string };

const email = z.string().trim().email("Masukkan email yang valid.").max(254);
const password = z.string().min(8, "Kata sandi minimal 8 karakter.").max(72);

function safeNextPath(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
  const url = new URL(value, "https://sikathalus.local");
  if (url.origin !== "https://sikathalus.local" || url.pathname === "/login" || url.pathname === "/register" || url.pathname.startsWith("/auth/")) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

function registrationErrorMessage(code: string | undefined, message: string): string {
  const normalizedCode = code?.toLowerCase() ?? "";
  const normalizedMessage = message.toLowerCase();

  if (normalizedCode.includes("user_already_exists") || normalizedCode.includes("email_exists") || normalizedMessage.includes("user already registered")) {
    return "Email ini sudah terdaftar. Coba masuk, atau gunakan Lupa kata sandi.";
  }
  if (normalizedCode.includes("over_email_send_rate_limit") || normalizedMessage.includes("email rate limit")) {
    return "Batas email Supabase tercapai (provider bawaan maksimal 2 email per jam untuk seluruh project). Jangan kirim ulang dulu; tunggu hingga batasnya pulih atau atur SMTP sendiri di Supabase.";
  }
  if (normalizedCode.includes("signup_disabled")) {
    return "Pendaftaran sedang dinonaktifkan di Supabase Auth. Aktifkan Sign-ups di pengaturan Authentication.";
  }
  if (normalizedMessage.includes("database error saving new user")) {
    return "Supabase menolak membuat profil pengguna. Pastikan migration database SikatHalus sudah berhasil dijalankan.";
  }
  if (normalizedCode.includes("weak_password") || normalizedMessage.includes("password should")) {
    return "Kata sandi belum memenuhi aturan Supabase. Gunakan minimal 8 karakter dan coba lagi.";
  }
  return "Pendaftaran gagal terhubung ke Supabase. Periksa koneksi, lalu coba lagi. Jika masih gagal, kirimkan pesan error dari terminal server.";
}

export async function register(_state: AuthState, formData: FormData): Promise<AuthState> {
  const nextPath = safeNextPath(formData.get("next")) ?? "/account";
  const parsed = z.object({ name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(100), email, password }).safeParse({
    name: formData.get("name"), email: formData.get("email"), password: formData.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Periksa kembali data kamu." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.name },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/auth/callback?${new URLSearchParams({ next: nextPath }).toString()}`,
    },
  });
  if (error) {
    console.error("[auth.register] Supabase signup failed", { code: error.code, message: error.message });
    return { error: registrationErrorMessage(error.code, error.message) };
  }
  if (data.session) redirect(nextPath);
  return { success: "Akun dibuat. Cek email kamu untuk mengonfirmasi pendaftaran." };
}

export async function login(_state: AuthState, formData: FormData): Promise<AuthState> {
  const nextPath = safeNextPath(formData.get("next"));
  const parsed = z.object({ email, password }).safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Periksa kembali data kamu." };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: "Email atau kata sandi tidak cocok." };
  if (nextPath) redirect(nextPath);
  const { data: profile } = await supabase.from("users").select("role").eq("id", data.user.id).maybeSingle();
  if (profile?.role === "customer" || profile?.role === "partner" || profile?.role === "admin") redirect(roleHome[profile.role as AppRole]);
  redirect("/login?error=profile_missing");
}

export async function requestPasswordReset(_state: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = email.safeParse(formData.get("email"));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Masukkan email yang valid." };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/auth/callback?next=/reset-password/update`,
  });
  return { success: "Jika alamat email terdaftar, tautan reset kata sandi akan dikirim." };
}

export async function updatePassword(_state: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = z.object({ password, confirmation: z.string() }).safeParse({
    password: formData.get("password"), confirmation: formData.get("confirmation"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Periksa kembali kata sandi." };
  if (parsed.data.password !== parsed.data.confirmation) return { error: "Konfirmasi kata sandi belum sama." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Tautan reset tidak valid atau sudah kedaluwarsa. Minta tautan baru." };
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: "Kata sandi belum dapat diperbarui. Coba lagi." };
  redirect("/account");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function getSignedInRole(): Promise<AppRole | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("users").select("role").eq("id", user.id).maybeSingle();
  if (data?.role === "partner" || data?.role === "admin") return data.role;
  return data?.role === "customer" ? "customer" : null;
}

export async function getRoleDestination(): Promise<string> {
  const role = await getSignedInRole();
  return role ? roleHome[role] : "/login";
}
