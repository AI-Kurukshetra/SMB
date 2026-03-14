import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CreditCard,
  Plus,
  SendHorizonal,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { canCreateAccounts, canSendMoney } from "@/lib/team/roles";
import { getCurrentTeamContext } from "@/lib/team/server";
import type { UserProfileRow } from "@/types";

function formatCurrency(cents: number, compact = false): string {
  if (compact && Math.abs(cents) >= 100_000_00) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(cents / 100);
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(cents / 100);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function accountGradientClass(type: string): string {
  const map: Record<string, string> = {
    checking: "account-card-checking",
    savings: "account-card-savings",
    reserve: "account-card-reserve",
    operating: "account-card-operating",
  };
  return map[type] ?? "account-card-default";
}

export default async function DashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profileData } = await supabase
    .from("users")
    .select("id, legal_first_name, legal_last_name, business_id")
    .eq("auth_user_id", user.id)
    .single();
  const profile = profileData as UserProfileRow;
  const businessId = profile?.business_id ?? null;
  const teamContext = await getCurrentTeamContext(supabase);
  const allowCreateAccount = canCreateAccounts(teamContext.role);
  const allowSendMoney = canSendMoney(teamContext.role);

  type AccountRow = {
    id: string;
    name: string;
    account_type: string;
    available_balance_cents: number;
    current_balance_cents: number;
    status: string;
    account_mask: string | null;
  };
  type TxRow = {
    id: string;
    description: string;
    amount_cents: number;
    direction: string;
    posted_at: string;
    status: string;
  };

  let accounts: AccountRow[] = [];
  let totalAvailableCents = 0;
  let totalInflowCents = 0;
  let totalOutflowCents = 0;
  let recentTransactions: TxRow[] = [];

  if (businessId) {
    const { data: accountsData } = await supabase
      .from("accounts")
      .select(
        "id, name, account_type, available_balance_cents, current_balance_cents, status, account_mask"
      )
      .eq("business_id", businessId)
      .in("status", ["active", "pending"])
      .order("is_primary", { ascending: false })
      .order("opened_at", { ascending: false })
      .limit(10);

    accounts = accountsData ?? [];
    totalAvailableCents = accounts.reduce(
      (s, a) => s + a.available_balance_cents,
      0
    );

    const { data: txData } = await supabase
      .from("transactions")
      .select("id, description, amount_cents, direction, posted_at, status")
      .eq("business_id", businessId)
      .order("posted_at", { ascending: false })
      .limit(10);

    recentTransactions = txData ?? [];
    totalInflowCents = recentTransactions
      .filter((t) => t.direction === "inflow")
      .reduce((s, t) => s + t.amount_cents, 0);
    totalOutflowCents = recentTransactions
      .filter((t) => t.direction === "outflow")
      .reduce((s, t) => s + t.amount_cents, 0);
  }

  const firstName = profile?.legal_first_name ?? "there";
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="space-y-7 max-w-7xl mx-auto">
      {/* ─── Page heading ─── */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--ink)] sm:text-3xl">
            {greeting}, {firstName} 👋
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        </div>

        {businessId && (
          <div className="flex items-center gap-3 mt-4 sm:mt-0">
            {allowCreateAccount && (
              <Link href="/dashboard/accounts?create=1" className="btn-secondary text-sm gap-1.5">
                <Plus className="h-4 w-4" />
                New account
              </Link>
            )}
            {allowSendMoney && (
              <Link href="/dashboard/transfers" className="btn-primary text-sm gap-1.5">
                <SendHorizonal className="h-4 w-4" />
                Send money
              </Link>
            )}
          </div>
        )}
      </div>

      {!businessId ? (
        /* ─── No business state ─── */
        <div className="card flex flex-col items-center justify-center py-16 text-center border-dashed">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--moss-faint)] text-[var(--moss)] mb-5">
            <Wallet className="h-8 w-8" />
          </div>
          <h2 className="font-display text-xl font-semibold text-[var(--ink)]">
            No business linked yet
          </h2>
          <p className="mt-2 max-w-sm text-sm text-[var(--muted)]">
            Link or create a business to see your accounts, balances and
            transactions.
          </p>
          <Link href="/dashboard/settings" className="btn-primary mt-6 text-sm">
            Go to Settings
          </Link>
        </div>
      ) : (
        <>
          {/* ─── KPI strip ─── */}
          <div className="grid gap-4 sm:grid-cols-3">
            {/* Total balance */}
            <div className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-gradient-to-br from-[var(--moss)] to-[var(--moss-deep)] p-6 text-white shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-widest text-white/70">
                  Total available
                </p>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15">
                  <TrendingUp className="h-4 w-4 text-white" />
                </span>
              </div>
              <p className="mt-4 font-display text-3xl font-bold tracking-tight">
                {formatCurrency(totalAvailableCents)}
              </p>
              <p className="mt-1 text-sm text-white/70">
                Across {accounts.length} account
                {accounts.length !== 1 ? "s" : ""}
              </p>
            </div>

            {/* Money in */}
            <div className="card flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <p className="stat-label">Money in</p>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100">
                  <ArrowDownLeft className="h-4 w-4 text-emerald-600" />
                </span>
              </div>
              <div>
                <p className="mt-4 font-display text-2xl font-bold text-emerald-600">
                  +{formatCurrency(totalInflowCents)}
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Last 10 transactions
                </p>
              </div>
            </div>

            {/* Money out */}
            <div className="card flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <p className="stat-label">Money out</p>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100">
                  <ArrowUpRight className="h-4 w-4 text-red-500" />
                </span>
              </div>
              <div>
                <p className="mt-4 font-display text-2xl font-bold text-red-500">
                  -{formatCurrency(totalOutflowCents)}
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Last 10 transactions
                </p>
              </div>
            </div>
          </div>

          {/* ─── Accounts ─── */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
                Accounts
              </h2>
              <Link
                href="/dashboard/accounts?create=1"
                className="text-sm font-medium text-[var(--moss)] hover:underline underline-offset-2"
              >
                View all →
              </Link>
            </div>

            {accounts.length === 0 ? (
              <div className="card text-center py-10 text-[var(--muted)] border-dashed">
                No accounts yet. Create one to get started.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {accounts.map((account) => (
                  <Link
                    key={account.id}
                    href="/dashboard/accounts?create=1"
                    className="group relative overflow-hidden rounded-[var(--radius-xl)] p-5 text-white shadow-[var(--shadow-card)] transition-all hover:shadow-[var(--shadow-md)] hover:scale-[1.01]"
                    style={{ minHeight: "9rem" }}
                  >
                    {/* Gradient bg */}
                    <div
                      className={`absolute inset-0 ${accountGradientClass(account.account_type)}`}
                    />
                    {/* Decorative circle */}
                    <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-white/10" />
                    <div className="absolute -right-2 -bottom-8 h-20 w-20 rounded-full bg-white/10" />

                    <div className="relative flex flex-col h-full justify-between">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-widest text-white/70">
                            {account.account_type}
                          </p>
                          <p className="mt-0.5 font-semibold text-white group-hover:underline underline-offset-2">
                            {account.name}
                          </p>
                        </div>
                        <CreditCard className="h-5 w-5 text-white/60" />
                      </div>
                      <div className="mt-6">
                        <p className="text-xs text-white/70">Available balance</p>
                        <p className="font-display text-xl font-bold text-white">
                          {formatCurrency(account.available_balance_cents)}
                        </p>
                        {account.account_mask && (
                          <p className="mt-1 text-xs text-white/50">
                            •••• {account.account_mask}
                          </p>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}

                {/* Add account card */}
                {allowCreateAccount && (
                  <Link
                    href="/dashboard/accounts?create=1"
                    className="flex flex-col items-center justify-center gap-2 rounded-[var(--radius-xl)] border-2 border-dashed border-[var(--border)] bg-white p-5 text-[var(--muted)] transition-colors hover:border-[var(--moss)] hover:text-[var(--moss)]"
                    style={{ minHeight: "9rem" }}
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-current">
                      <Plus className="h-5 w-5" />
                    </div>
                    <span className="text-sm font-medium">Add account</span>
                  </Link>
                )}
              </div>
            )}
          </section>

          {/* ─── Recent transactions ─── */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
                Recent transactions
              </h2>
              <Link
                href="/dashboard/transactions"
                className="text-sm font-medium text-[var(--moss)] hover:underline underline-offset-2"
              >
                View all →
              </Link>
            </div>

            <div className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-white shadow-[var(--shadow-panel)] overflow-hidden">
              {recentTransactions.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-14 text-center text-[var(--muted)]">
                  <ArrowRightLeft className="h-10 w-10 mb-3 opacity-30" />
                  <p className="font-medium">No transactions yet</p>
                  <p className="text-sm mt-1">
                    Make your first transfer to see activity here.
                  </p>
                </div>
              ) : (
                <ul>
                  {recentTransactions.map((tx, i) => {
                    const isInflow = tx.direction === "inflow";
                    return (
                      <li
                        key={tx.id}
                        className={`flex items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-[var(--canvas)] ${
                          i < recentTransactions.length - 1
                            ? "border-b border-[var(--border)]"
                            : ""
                        }`}
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                              isInflow
                                ? "bg-emerald-50 text-emerald-600"
                                : "bg-red-50 text-red-500"
                            }`}
                          >
                            {isInflow ? (
                              <ArrowDownLeft className="h-4 w-4" />
                            ) : (
                              <ArrowUpRight className="h-4 w-4" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[var(--ink)] text-sm">
                              {tx.description}
                            </p>
                            <p className="text-xs text-[var(--muted)] mt-0.5">
                              {formatDate(tx.posted_at)}
                              {tx.status !== "posted" && (
                                <span className="ml-2 inline-flex items-center rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                                  {tx.status}
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 text-sm font-semibold ${
                            isInflow
                              ? "text-emerald-600"
                              : "text-[var(--ink)]"
                          }`}
                        >
                          {isInflow ? "+" : "−"}
                          {formatCurrency(Math.abs(tx.amount_cents))}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

// Keep ArrowRightLeft for empty state — imported from lucide-react
function ArrowRightLeft(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="m16 3 4 4-4 4" />
      <path d="M20 7H4" />
      <path d="m8 21-4-4 4-4" />
      <path d="M4 17h16" />
    </svg>
  );
}
