import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { UserProfileRow, BusinessDisplayRow } from "@/types";

export default async function SettingsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: profileData } = await supabase
    .from("users")
    .select("legal_first_name, legal_last_name, work_email, business_id")
    .eq("auth_user_id", user.id)
    .single();
  const profile = profileData as UserProfileRow;

  let business: BusinessDisplayRow = null;
  if (profile?.business_id) {
    const { data: businessData } = await supabase
      .from("businesses")
      .select("display_name, legal_name")
      .eq("id", profile.business_id)
      .single();
    business = businessData as BusinessDisplayRow;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[var(--ink)]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Your profile and business settings.
        </p>
      </div>

      <div className="card">
        <h2 className="text-sm font-medium uppercase tracking-wide text-[var(--muted)]">
          Profile
        </h2>
        <dl className="mt-4 space-y-3">
          <div>
            <dt className="text-xs text-[var(--muted)]">Name</dt>
            <dd className="font-medium text-[var(--ink)]">
              {profile?.legal_first_name} {profile?.legal_last_name}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--muted)]">Email</dt>
            <dd className="font-medium text-[var(--ink)]">{profile?.work_email}</dd>
          </div>
        </dl>
      </div>

      {business && (
        <div className="card">
          <h2 className="text-sm font-medium uppercase tracking-wide text-[var(--muted)]">
            Business
          </h2>
          <dl className="mt-4 space-y-3">
            <div>
              <dt className="text-xs text-[var(--muted)]">Display name</dt>
              <dd className="font-medium text-[var(--ink)]">{business.display_name}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--muted)]">Legal name</dt>
              <dd className="font-medium text-[var(--ink)]">{business.legal_name}</dd>
            </div>
          </dl>
        </div>
      )}

      <p className="text-sm text-[var(--muted)]">
        <Link href="/dashboard" className="link">
          ← Back to overview
        </Link>
      </p>
    </div>
  );
}
