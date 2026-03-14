import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ChevronDown, LogOut } from "lucide-react";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { NotificationsBell } from "@/components/dashboard/notifications-bell";
import { getCurrentTeamContext } from "@/lib/team/server";
import { canSendMoney } from "@/lib/team/roles";
import type { UserProfileRow, BusinessDisplayRow } from "@/types";

function Initials({ name }: { name: string }) {
  const parts = name.trim().split(" ");
  const letters = parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--moss)] text-xs font-bold text-white select-none">
      {letters || "?"}
    </span>
  );
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: profileData } = await supabase
    .from("users")
    .select("id, legal_first_name, legal_last_name, work_email, business_id")
    .eq("auth_user_id", user.id)
    .single();
  const profile = profileData as UserProfileRow;

  const businessId = profile?.business_id ?? null;
  let business: BusinessDisplayRow = null;
  if (businessId) {
    const { data: businessData } = await supabase
      .from("businesses")
      .select("display_name")
      .eq("id", businessId)
      .single();
    business = businessData as BusinessDisplayRow;
  }
  const teamContext = await getCurrentTeamContext(supabase);
  const allowSendMoney = canSendMoney(teamContext.role);

  const fullName = `${profile?.legal_first_name ?? ""} ${profile?.legal_last_name ?? ""}`.trim();
  const displayName = fullName || profile?.work_email || "User";

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--canvas)]">
      {/* ─── Sidebar ─── */}
      <aside
        className="hidden lg:flex flex-col w-[var(--sidebar-w)] shrink-0"
        style={{ backgroundColor: "var(--sidebar-bg)" }}
      >
        {/* Logo */}
        <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-white/10 px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius)] bg-[var(--moss)] text-white text-sm font-bold shadow">
            S
          </span>
          <span className="font-display text-base font-semibold text-white">
            SMB Banking
          </span>
        </div>

        {/* Business badge */}
        {business && (
          <div className="mx-3 mt-4 rounded-[var(--radius)] border border-white/10 bg-white/5 px-3 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--sidebar-muted)] leading-none mb-0.5">
              Business
            </p>
            <p className="text-sm font-medium text-white truncate">
              {business.display_name}
            </p>
          </div>
        )}

        {/* Nav */}
        <div className="flex-1 overflow-y-auto py-4">
          <DashboardNav canSendMoney={allowSendMoney} />
        </div>

        {/* User footer */}
        <div className="border-t border-white/10 p-3">
          <div className="flex items-center gap-3 rounded-[var(--radius)] px-2 py-2">
            <Initials name={displayName} />
            <div className="flex-1 min-w-0">
              <p className="truncate text-sm font-medium text-white leading-none mb-0.5">
                {displayName}
              </p>
              <p className="truncate text-xs text-[var(--sidebar-muted)]">
                {profile?.work_email}
              </p>
            </div>
          </div>
          <form action="/auth/signout" method="post" className="mt-1">
            <button
              type="submit"
              className="flex w-full items-center gap-2.5 rounded-[var(--radius)] px-2 py-2 text-xs font-medium text-[var(--sidebar-muted)] transition-colors hover:bg-white/5 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* ─── Main area ─── */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top header */}
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-[var(--border)] bg-white px-5 sm:px-8 shadow-[var(--shadow-xs)]">
          {/* Left: page breadcrumb (mobile also shows logo) */}
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="lg:hidden font-display text-base font-semibold text-[var(--ink)]"
            >
              SMB Banking
            </Link>
            {business && (
              <span className="hidden lg:inline-flex items-center gap-1.5 text-sm text-[var(--muted)]">
                <span className="font-medium text-[var(--ink)]">{business.display_name}</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </span>
            )}
          </div>

          {/* Right: actions */}
          <div className="flex items-center gap-3">
            <NotificationsBell />

            {/* User pill (desktop) */}
            <div className="hidden lg:flex items-center gap-2.5 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--canvas)] px-3 py-1.5">
              <Initials name={displayName} />
              <div className="text-left">
                <p className="text-xs font-semibold text-[var(--ink)] leading-none">
                  {displayName}
                </p>
                <p className="text-[10px] text-[var(--muted)] leading-none mt-0.5">
                  {profile?.work_email}
                </p>
              </div>
            </div>

            {/* Mobile sign out */}
            <form action="/auth/signout" method="post" className="lg:hidden">
              <button type="submit" className="btn-ghost p-2">
                <LogOut className="h-4 w-4" />
              </button>
            </form>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-5 sm:p-7 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
