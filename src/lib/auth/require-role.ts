import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { roleHome, type AppRole } from "./roles";

export async function requireRole(requiredRole: AppRole) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("users").select("role, full_name, phone").eq("id", user.id).maybeSingle();
  if (!profile) redirect("/login?error=profile_missing");
  if (profile.role !== requiredRole) redirect(roleHome[profile.role as AppRole]);
  return { user, profile };
}
