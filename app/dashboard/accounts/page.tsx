import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AccountsPageClient } from "@/components/dashboard/accounts-page-client";
import { canCreateAccounts } from "@/lib/team/roles";
import { getCurrentTeamContext } from "@/lib/team/server";
import type { BusinessDisplayRow, UserProfileRow } from "@/types";
import type { Tables } from "@/types/database";

type AccountCardItem = Pick<
  Tables<"accounts">,
  | "account_mask"
  | "account_type"
  | "available_balance_cents"
  | "id"
  | "name"
  | "status"
>;

export default async function AccountsPage() {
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
  const businessId = profile?.business_id ?? null;
  let business: BusinessDisplayRow = null;
  let accounts: AccountCardItem[] = [];
  const teamContext = await getCurrentTeamContext(supabase);
  const allowCreateAccount = canCreateAccounts(teamContext.role);

  if (businessId) {
    const [{ data: businessData }, { data: accountData }] = await Promise.all([
      supabase
        .from("businesses")
        .select("display_name, legal_name")
        .eq("id", businessId)
        .single(),
      supabase
        .from("accounts")
        .select(
          "id, account_mask, account_type, available_balance_cents, name, status"
        )
        .eq("business_id", businessId)
        .in("account_type", ["checking", "savings"])
        .order("is_primary", { ascending: false })
        .order("opened_at", { ascending: false }),
    ]);

    business = businessData as BusinessDisplayRow;
    accounts = (accountData ?? []) as AccountCardItem[];
  }

  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-[var(--radius-xl)] bg-slate-200/50" />}>
      <AccountsPageClient
        businessLinked={Boolean(businessId)}
        businessName={business?.display_name ?? null}
        accounts={accounts}
        canCreateAccount={allowCreateAccount}
      />
    </Suspense>
  );
}
