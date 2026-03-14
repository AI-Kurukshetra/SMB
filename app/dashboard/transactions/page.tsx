import Link from "next/link";
import { redirect } from "next/navigation";
import { Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { UserProfileRow } from "@/types";
import type { Tables } from "@/types/database";

type SearchParams = {
  account?: string;
  category?: string;
  from?: string;
  q?: string;
  to?: string;
};

type TransactionListItem = {
  account_id: string;
  amount_cents: number;
  category_id: string | null;
  description: string;
  direction: "inflow" | "outflow";
  id: string;
  pending: boolean;
  posted_at: string;
  source: "transaction" | "transfer";
  status: string;
};

function formatCurrency(cents: number): string {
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

function normalizeDate(value?: string) {
  if (!value) {
    return "";
  }

  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
}

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams?: SearchParams;
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/auth/login");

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

  let accounts: Array<Pick<Tables<"accounts">, "id" | "name">> = [];
  let categories: Array<Pick<Tables<"categories">, "id" | "name" | "slug">> = [];
  let transactions: TransactionListItem[] = [];

  if (businessId) {
    const [{ data: accountData }, { data: categoryData }] = await Promise.all([
      supabase
        .from("accounts")
        .select("id, name")
        .eq("business_id", businessId)
        .order("name", { ascending: true }),
      supabase
        .from("categories")
        .select("id, name, slug")
        .eq("business_id", businessId)
        .order("name", { ascending: true }),
    ]);

    accounts = (accountData ?? []) as Array<Pick<Tables<"accounts">, "id" | "name">>;
    categories = (categoryData ?? []) as Array<
      Pick<Tables<"categories">, "id" | "name" | "slug">
    >;

    const selectedCategory = categories.find(
      (category) => category.slug === filters.category
    );

    let query = supabase
      .from("transactions")
      .select(
        "id, description, amount_cents, direction, pending, posted_at, status, account_id, category_id"
      )
      .eq("business_id", businessId)
      .order("pending", { ascending: false })
      .order("posted_at", { ascending: false })
      .limit(50);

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

    const { data } = await query;
    const transactionRows = (data ?? []) as Array<
      Pick<
        Tables<"transactions">,
        | "id"
        | "description"
        | "amount_cents"
        | "direction"
        | "pending"
        | "posted_at"
        | "status"
        | "account_id"
        | "category_id"
      >
    >;

    let transferRows: Array<
      Pick<
        Tables<"transfers">,
        | "id"
        | "amount_cents"
        | "created_at"
        | "description"
        | "from_account_id"
        | "metadata"
        | "reference"
        | "status"
        | "transfer_rail"
      >
    > = [];

    if (!selectedCategory) {
      let transferQuery = supabase
        .from("transfers")
        .select(
          "id, amount_cents, created_at, description, from_account_id, metadata, reference, status, transfer_rail"
        )
        .eq("business_id", businessId)
        .order("created_at", { ascending: false })
        .limit(50);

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
      transferRows = (transferData ?? []) as typeof transferRows;
    }

    const mappedTransactions: TransactionListItem[] = transactionRows.map((row) => ({
      account_id: row.account_id,
      amount_cents: row.amount_cents,
      category_id: row.category_id,
      description: row.description,
      direction: row.direction === "inflow" ? "inflow" : "outflow",
      id: row.id,
      pending: Boolean(row.pending || row.status === "pending"),
      posted_at: row.posted_at,
      source: "transaction",
      status: row.status,
    }));

    const mappedTransfers: TransactionListItem[] = transferRows.map((row) => {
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
        id: row.id,
        pending: row.status === "pending",
        posted_at: row.created_at,
        source: "transfer",
        status: row.status,
      };
    });

    transactions = [...mappedTransactions, ...mappedTransfers]
      .sort((a, b) => {
        if (a.pending !== b.pending) return a.pending ? -1 : 1;
        return new Date(b.posted_at).getTime() - new Date(a.posted_at).getTime();
      })
      .slice(0, 50);
  }

  const accountMap = new Map(accounts.map((account) => [account.id, account.name]));
  const categoryMap = new Map(categories.map((category) => [category.id, category.name]));
  const hasFilters = Boolean(
    filters.account || filters.category || filters.from || filters.q || filters.to
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[var(--ink)]">
          Transactions
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          View and search your transaction history.
        </p>
      </div>

      {!businessId ? (
        <div className="card text-center text-[var(--muted)]">
          Link a business in Settings to see transactions.
        </div>
      ) : (
        <>
          <div className="card space-y-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="section-label">Filters</p>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Search descriptions, narrow by account or category, and filter
                  by date range.
                </p>
              </div>
              {hasFilters && (
                <Link href="/dashboard/transactions" className="btn-secondary">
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

          {transactions.length === 0 ? (
            <div className="card text-center text-[var(--muted)]">
              {hasFilters
                ? "No transactions match the current filters."
                : "No transactions yet."}
            </div>
          ) : (
            <div className="card overflow-hidden p-0">
              <ul className="divide-y divide-[var(--border)]">
                {transactions.map((tx) => (
                  <li
                    key={`${tx.source}-${tx.id}`}
                    className="flex items-center justify-between gap-4 px-6 py-4"
                  >
                    <div>
                      <p className="font-medium text-[var(--ink)]">
                        {tx.description}
                      </p>
                      <p className="text-xs text-[var(--muted)]">
                        {formatDate(tx.posted_at)} ·{" "}
                        {tx.source === "transfer"
                          ? "Transfer"
                          : (tx.category_id
                              ? categoryMap.get(tx.category_id)
                              : null) ?? "Uncategorized"}{" "}
                        ·{" "}
                        {accountMap.get(tx.account_id) ?? "Unknown account"}
                        {(tx.pending || tx.status === "pending") && (
                          <span className="ml-2 inline-flex items-center rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                            Pending
                          </span>
                        )}
                      </p>
                    </div>
                    <span
                      className={
                        tx.direction === "inflow"
                          ? "font-medium text-emerald-600 dark:text-emerald-400"
                          : "font-medium text-[var(--ink)]"
                      }
                    >
                      {tx.direction === "inflow" ? "+" : "-"}
                      {formatCurrency(Math.abs(tx.amount_cents))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      <p className="text-sm text-[var(--muted)]">
        <Link href="/dashboard" className="link">
          ← Back to overview
        </Link>
      </p>
    </div>
  );
}
