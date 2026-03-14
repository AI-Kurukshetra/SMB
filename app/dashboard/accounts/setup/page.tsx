import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { UserProfileRow } from "@/types";
import { BusinessAccountSetupClient } from "@/components/dashboard/business-account-setup-client";

export default async function AccountsSetupPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const { data: profileData } = await supabase
    .from("users")
    .select("business_id")
    .eq("auth_user_id", user.id)
    .single();

  const profile = profileData as UserProfileRow;

  if (profile?.business_id) {
    redirect("/dashboard/accounts");
  }

  return <BusinessAccountSetupClient />;
}
