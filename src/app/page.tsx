import HomePageContent from "@/components/homepage";
import { createClient } from "@/lib/supabase/server";
import type { AppRole } from "@/lib/auth/roles";
import type { UserInfo } from "@/components/site-header";
import "./homepage.css";
import "./site-overrides.css";
import "./extra-overrides.css";
import "./header-fixes.css";

export default async function HomePage() {
  let userInfo: UserInfo | null = null;
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase
        .from("users")
        .select("role, full_name")
        .eq("id", user.id)
        .maybeSingle();
      if (profile) {
        userInfo = {
          email: user.email ?? "",
          fullName: profile.full_name as string,
          role: profile.role as AppRole,
        };
      }
    }
  } catch {
    // ignore auth errors
  }
  return <HomePageContent userInfo={userInfo} />;
}
