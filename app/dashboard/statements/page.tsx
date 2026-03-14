import Link from "next/link";
import { redirect } from "next/navigation";
import { Download, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { UserProfileRow } from "@/types";
import type { Tables } from "@/types/database";

type AccountRow = Pick<Tables<"accounts">, "account_mask" | "id" | "name">;
type CategoryRow = Pick<Tables<"categories">, "id" | "name" | "slug">;
type TransactionRow = Pick<
  Tables<"transactions">,
  | "account_id"
  | "amount_cents"
  | "direction"
  | "posted_at"
  | "category_id"
  | "description"
  | "pending"
  | "status"
>;
type TransferRow = Pick<
  Tables<"transfers">,
  | "amount_cents"
  | "created_at"
  | "description"
  | "from_account_id"
  | "metadata"
  | "status"
  | "transfer_rail"
>;

type StatementItem = {
  accountId: string;
  accountMask: string | null;
  accountName: string;
  month: number;
  monthLabel: string;
  pendingCount: number;
  transactionCount: number;
  year: number;
};

type SearchParams = {
  account?: string;
  category?: string;
  from?: string;
  q?: string;
  to?: string;
};

function getMonthLabel(year: number, month: number) {
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

function normalizeDate(value?: string) {
  if (!value) return "";
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
}

function buildStatements(accounts: AccountRow[], transactions: TransactionRow[]) {
  const accountMap = new Map(accounts.map((account) => [account.id, account]));
  const grouped = new Map<string, StatementItem>();

  for (const transaction of transactions) {
    const account = accountMap.get(transaction.account_id);
    if (!account) continue;

    const postedAt = new Date(transaction.posted_at);
    const year = postedAt.getUTCFullYear();
    const month = postedAt.getUTCMonth() + 1;
    const key = `${account.id}:${year}-${String(month).padStart(2, "0")}`;
    const existing = grouped.get(key);

    if (existing) {
      existing.transactionCount += 1;
      if (transaction.pending || transaction.status === "pending") {
        existing.pendingCount += 1;
      }
      continue;
    }

    grouped.set(key, {
      accountId: account.id,
      accountMask: account.account_mask,
      accountName: account.name,
      month,
      monthLabel: getMonthLabel(year, month),
      pendingCount: transaction.pending || transaction.status === "pending" ? 1 : 0,
      transactionCount: 1,
      year,
    });
  }

  return Array.from(grouped.values()).sort((a, b) => {
    if (a.accountName !== b.accountName) {
      return a.accountName.localeCompare(b.accountName);
    }
    return b.year * 100 + b.month - (a.year * 100 + a.month);
  });
}

export default async function StatementsPage({
  searchParams,
}: {
  searchParams?: SearchParams;
}) {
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
  const filters = {
    account: searchParams?.account?.trim() ?? "",
    category: searchParams?.category?.trim() ?? "",
    from: normalizeDate(searchParams?.from),
    q: searchParams?.q?.trim() ?? "",
    to: normalizeDate(searchParams?.to),
  };

  let businessName: string | null = null;
  let statements: StatementItem[] = [];
  let accounts: AccountRow[] = [];
  let categories: CategoryRow[] = [];

  if (businessId) {
    const [{ data: businessData }, { data: accountsData }, { data: categoriesData }] =
      await Promise.all([
        supabase
          .from("businesses")
          .select("display_name")
          .eq("id", businessId)
          .single(),
        supabase
          .from("accounts")
          .select("id, name, account_mask")
          .eq("business_id", businessId)
          .order("name", { ascending: true }),
        supabase
          .from("categories")
          .select("id, name, slug")
          .eq("business_id", businessId)
          .order("name", { ascending: true }),
      ]);

    businessName =
      (businessData as Pick<Tables<"businesses">, "display_name"> | null)?.display_name ??
      null;
    accounts = (accountsData ?? []) as AccountRow[];
    categories = (categoriesData ?? []) as CategoryRow[];
    const selectedCategory = categories.find((category) => category.slug === filters.category);

    let query = supabase
      .from("transactions")
      .select(
        "account_id, posted_at, amount_cents, direction, category_id, description, pending, status"
      )
      .eq("business_id", businessId)
      .order("pending", { ascending: false })
      .order("posted_at", { ascending: false });

    if (filters.account) {
      query = query.eq("account_id", filters.account);
    }

    if (selectedCategory) {
      query = query.eq("category_id", selectedCategory.id);
    }

    if (filters.from) {
      query = query.gte("posted_at", `${filters.from}T00:00:00.000Z`);
    }

    if (filters.to) {
      query = query.lte("posted_at", `${filters.to}T23:59:59.999Z`);
    }

    if (filters.q) {
      const safeSearch = filters.q.replace(/[%_]/g, "");
      query = query.ilike("description", `%${safeSearch}%`);
    }

    const { data: transactionsData } = await query;
    const transactions = (transactionsData ?? []) as TransactionRow[];

    let transfers: TransferRow[] = [];
    if (!selectedCategory) {
      let transferQuery = supabase
        .from("transfers")
        .select(
          "from_account_id, created_at, amount_cents, description, metadata, status, transfer_rail"
        )
        .eq("business_id", businessId)
        .order("created_at", { ascending: false });

      if (filters.account) {
        transferQuery = transferQuery.eq("from_account_id", filters.account);
      }

      if (filters.from) {
        transferQuery = transferQuery.gte("created_at", `${filters.from}T00:00:00.000Z`);
      }

      if (filters.to) {
        transferQuery = transferQuery.lte("created_at", `${filters.to}T23:59:59.999Z`);
      }

      if (filters.q) {
        const safeSearch = filters.q.replace(/[%_]/g, "");
        transferQuery = transferQuery.or(
          `description.ilike.%${safeSearch}%,reference.ilike.%${safeSearch}%`
        );
      }

      const { data: transferData } = await transferQuery;
      transfers = (transferData ?? []) as TransferRow[];
    }

    const mappedTransfers: TransactionRow[] = transfers.map((row) => {
      const metadata =
        row.metadata && typeof row.metadata === "object"
          ? (row.metadata as Record<string, string | null>)
          : ({} as Record<string, string | null>);
      const recipientName = metadata.recipient_name?.trim() || null;
      const fallbackDescription = `Transfer ${row.transfer_rail.toUpperCase()}${
        recipientName ? ` to ${recipientName}` : ""
      }`;
      return {
        account_id: row.from_account_id,
        amount_cents: row.amount_cents,
        category_id: null,
        description: row.description?.trim() || fallbackDescription,
        direction: "outflow",
        pending: row.status === "pending",
        posted_at: row.created_at,
        status: row.status,
      };
    });

    statements = buildStatements(accounts, [...transactions, ...mappedTransfers]);
  }

  const hasFilters = Boolean(
    filters.account || filters.category || filters.from || filters.q || filters.to
  );

  const groupedByAccount = statements.reduce<Record<string, StatementItem[]>>((acc, statement) => {
    if (!acc[statement.accountId]) {
      acc[statement.accountId] = [];
    }
    acc[statement.accountId].push(statement);
    return acc;
  }, {});

  const orderedAccountGroups = Object.entries(groupedByAccount).sort((a, b) =>
    a[1][0].accountName.localeCompare(b[1][0].accountName)
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="section-label">Statements</p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-[var(--ink)]">
          Monthly statements
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Download account statements by month for {businessName ?? "your business"}.
        </p>
      </div>

      {!businessId ? (
        <div className="card text-center text-[var(--muted)]">
          Link a business in Settings to view statements.
        </div>
      ) : (
        <div className="card space-y-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="section-label">Filters</p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Match statement data with your transactions filters.
              </p>
            </div>
            {hasFilters && (
              <Link href="/dashboard/statements" className="btn-secondary">
                Reset filters
              </Link>
            )}
          </div>

          <form className="grid gap-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1.15fr)_repeat(4,minmax(0,0.9fr))]">
            <label className="relative block min-w-0">
              <span className="sr-only">Search transactions</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
              <input
                name="q"
                defaultValue={filters.q}
                type="search"
                className="input-base pl-9"
                placeholder="Search descriptions"
              />
            </label>

            <select
              name="account"
              defaultValue={filters.account}
              className="input-base min-w-0"
            >
              <option value="">All accounts</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>

            <select
              name="category"
              defaultValue={filters.category}
              className="input-base min-w-0"
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </select>

            <input
              name="from"
              defaultValue={filters.from}
              type="date"
              className="input-base min-w-0"
            />

            <div className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
              <input
                name="to"
                defaultValue={filters.to}
                type="date"
                className="input-base min-w-0"
              />
              <button
                type="submit"
                className="btn-primary w-full shrink-0 justify-center sm:w-auto"
              >
                Apply
              </button>
            </div>
          </form>
        </div>
      )}

      {!businessId ? null : statements.length === 0 ? (
        <div className="card text-center text-[var(--muted)]">
          {hasFilters
            ? "No statement rows match the current filters."
            : "No statements available yet. Statements appear when account transactions exist."}
        </div>
      ) : (
        <div className="space-y-4">
          {orderedAccountGroups.map(([, rows]) => {
            const account = rows[0];
            return (
              <section key={account.accountId} className="card overflow-hidden p-0">
                <div className="border-b border-[var(--border)] px-6 py-5">
                  <p className="text-sm font-semibold text-[var(--ink)]">
                    {account.accountName} - **** {account.accountMask ?? "----"}
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-[var(--border)]">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">
                          Statement
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">
                          Transactions
                        </th>
                        <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] bg-white">
                      {rows.map((statement) => (
                        <tr key={`${statement.accountId}-${statement.year}-${statement.month}`}>
                          <td className="px-6 py-4 text-sm font-medium text-[var(--ink)]">
                            {statement.accountName} - {statement.monthLabel}
                          </td>
                          <td className="px-6 py-4 text-sm text-[var(--muted)]">
                            {statement.transactionCount} transaction
                            {statement.transactionCount === 1 ? "" : "s"}
                            {statement.pendingCount > 0 && (
                              <span className="ml-2 inline-flex items-center rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                                {statement.pendingCount} pending
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <a
                              href={`/api/statements/download?${new URLSearchParams({
                                account: filters.account,
                                accountId: statement.accountId,
                                category: filters.category,
                                from: filters.from,
                                month: String(statement.month),
                                q: filters.q,
                                to: filters.to,
                                year: String(statement.year),
                              }).toString()}`}
                              className="btn-secondary inline-flex"
                            >
                              <Download className="h-4 w-4" />
                              Download PDF
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          })}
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
