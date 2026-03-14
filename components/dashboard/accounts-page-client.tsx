"use client";

import { useMemo, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Building2,
  CreditCard,
  Landmark,
  Plus,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import Link from "next/link";
import type { ApiResponse } from "@/types";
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

type AccountsPageClientProps = {
  businessLinked: boolean;
  businessName: string | null;
  accounts: AccountCardItem[];
  canCreateAccount: boolean;
};

function formatCurrency(cents: number) {
  return new Intl.NumberFormat("en-US", {
    currency: "USD",
    minimumFractionDigits: 2,
    style: "currency",
  }).format(cents / 100);
}

function formatAccountType(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function getAccountTone(value: string) {
  switch (value) {
    case "checking":
      return "account-card-checking";
    case "savings":
      return "account-card-savings";
    default:
      return "account-card-default";
  }
}

function getAccountIcon(value: string) {
  switch (value) {
    case "checking":
      return Landmark;
    case "savings":
      return Wallet;
    default:
      return CreditCard;
  }
}

function maskAccountNumber(mask: string | null) {
  return mask ? `•••• ${mask}` : "Pending assignment";
}

type CreateAccountModalProps = {
  onClose: () => void;
  onCreated: () => void;
};

function CreateAccountModal({
  onClose,
  onCreated,
}: CreateAccountModalProps) {
  const [accountType, setAccountType] = useState<"checking" | "savings">(
    "checking"
  );
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch("/api/accounts", {
        body: JSON.stringify({
          accountType,
          name,
        }),
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        method: "POST",
      });

      const result = (await response.json()) as ApiResponse<AccountCardItem>;
      setLoading(false);

      if (!response.ok || !result.success) {
        setError(result.error ?? "Unable to create account.");
        return;
      }

      onCreated();
    } catch (err) {
      setLoading(false);
      setError(
        err instanceof Error ? err.message : "Network error. Please try again."
      );
    }
  }

  const modalContent = (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 px-4 py-8 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-[var(--radius-2xl)] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-md)]">
        <div className="flex items-start justify-between border-b border-[var(--border)] px-6 py-5">
          <div>
            <p className="section-label">New account</p>
            <h2 className="mt-1 font-display text-xl font-semibold text-[var(--ink)]">
              Create an account
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Add a new checking or savings account for this business.
            </p>
          </div>
          <button type="button" onClick={onClose} className="btn-ghost p-2">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 py-6">
          {error && (
            <div
              className="rounded-[var(--radius)] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
              role="alert"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="accountName"
              className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
            >
              Account name
            </label>
            <input
              id="accountName"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-base"
              placeholder="Payroll"
            />
          </div>

          <div>
            <label
              htmlFor="accountType"
              className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
            >
              Account type
            </label>
            <select
              id="accountType"
              value={accountType}
              onChange={(e) =>
                setAccountType(e.target.value as "checking" | "savings")
              }
              className="input-base"
            >
              <option value="checking">Checking</option>
              <option value="savings">Savings</option>
            </select>
          </div>

          <div className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--moss-faint)] px-4 py-3 text-sm text-[var(--ink-secondary)]">
            The new account starts at a $0.00 balance and will be linked to the
            current business immediately.
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary"
              disabled={loading}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={loading}>
              <Plus className="h-4 w-4" />
              {loading ? "Creating..." : "Create account"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  if (typeof document !== "undefined") {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}

export function AccountsPageClient({
  accounts,
  businessLinked,
  businessName,
  canCreateAccount,
}: AccountsPageClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [modalOpen, setModalOpen] = useState(false);

  // Open modal when navigating with ?create=1 (e.g. from dashboard "New account")
  useEffect(() => {
    if (searchParams.get("create") === "1" && businessLinked && canCreateAccount) {
      setModalOpen(true);
    }
  }, [searchParams, businessLinked, canCreateAccount]);

  function closeModalAndClearParam() {
    setModalOpen(false);
    const url = new URL(window.location.href);
    url.searchParams.delete("create");
    router.replace(url.pathname + (url.search || ""));
  }

  const totals = useMemo(
    () =>
      accounts.reduce(
        (summary, account) => {
          summary.totalBalance += account.available_balance_cents;
          summary.totalCount += 1;
          return summary;
        },
        {
          totalBalance: 0,
          totalCount: 0,
        }
      ),
    [accounts]
  );

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="section-label">Accounts</p>
            <h1 className="mt-1 font-display text-3xl font-semibold text-[var(--ink)]">
              Operating balances
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">
              {businessLinked
                ? `Monitor your checking and savings accounts for ${
                    businessName ?? "your business"
                  }.`
                : "Link a business before you start creating and managing bank accounts."}
            </p>
          </div>

          {businessLinked && canCreateAccount && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="btn-primary"
            >
              <Plus className="h-4 w-4" />
              Create Account
            </button>
          )}
        </div>

        {!businessLinked ? (
          <div className="card overflow-hidden">
            <div className="flex flex-col items-center justify-center gap-4 rounded-[var(--radius-xl)] border border-dashed border-[var(--border-strong)] bg-[var(--moss-faint)] px-6 py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--moss-light)] text-[var(--moss)]">
                <Building2 className="h-6 w-6" />
              </div>
              <div className="space-y-2">
                <h2 className="font-display text-xl font-semibold text-[var(--ink)]">
                  No business linked yet
                </h2>
                <p className="max-w-md text-sm text-[var(--muted)]">
                  Accounts belong to a business. Link your business here, then
                  open your first checking or savings account without leaving
                  the Accounts area.
                </p>
              </div>
              <Link href="/dashboard/accounts/setup" className="btn-primary">
                <ArrowRight className="h-4 w-4" />
                Link business and create account
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(280px,0.9fr)]">
              <div className="card space-y-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="section-label">Portfolio balance</p>
                    <p className="mt-2 stat-value">
                      {formatCurrency(totals.totalBalance)}
                    </p>
                    <p className="mt-2 text-sm text-[var(--muted)]">
                      Across {totals.totalCount} active deposit account
                      {totals.totalCount === 1 ? "" : "s"}.
                    </p>
                  </div>
                  <div className="rounded-[var(--radius-xl)] bg-[var(--moss-faint)] p-3 text-[var(--moss)]">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--canvas)] px-4 py-4">
                    <p className="stat-label">Checking accounts</p>
                    <p className="mt-2 text-2xl font-semibold text-[var(--ink)]">
                      {
                        accounts.filter((account) => account.account_type === "checking")
                          .length
                      }
                    </p>
                  </div>
                  <div className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--canvas)] px-4 py-4">
                    <p className="stat-label">Savings accounts</p>
                    <p className="mt-2 text-2xl font-semibold text-[var(--ink)]">
                      {
                        accounts.filter((account) => account.account_type === "savings")
                          .length
                      }
                    </p>
                  </div>
                </div>
              </div>

              <div className="card space-y-4">
                <div>
                  <p className="section-label">Controls</p>
                  <h2 className="mt-1 font-display text-xl font-semibold text-[var(--ink)]">
                    Open a new ledger
                  </h2>
                </div>
                <p className="text-sm text-[var(--muted)]">
                  Create dedicated accounts for payroll, taxes, or cash reserves
                  without leaving the dashboard.
                </p>
                {canCreateAccount && (
                  <button
                    type="button"
                    onClick={() => setModalOpen(true)}
                    className="btn-secondary w-full justify-center"
                  >
                    <Plus className="h-4 w-4" />
                    Create Account
                  </button>
                )}
              </div>
            </div>

            {accounts.length === 0 ? (
              <div className="card">
                <div className="flex flex-col items-center justify-center gap-4 rounded-[var(--radius-xl)] border border-dashed border-[var(--border-strong)] bg-white px-6 py-16 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--moss-light)] text-[var(--moss)]">
                    <CreditCard className="h-6 w-6" />
                  </div>
                  <div className="space-y-2">
                    <h2 className="font-display text-xl font-semibold text-[var(--ink)]">
                      No accounts yet
                    </h2>
                    <p className="max-w-md text-sm text-[var(--muted)]">
                      Create your first checking or savings account to start
                      tracking balances for this business.
                    </p>
                  </div>
                  {canCreateAccount && (
                    <button
                      type="button"
                      onClick={() => setModalOpen(true)}
                      className="btn-primary"
                    >
                      <Plus className="h-4 w-4" />
                      Create your first account
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid gap-5 xl:grid-cols-2">
                {accounts.map((account) => {
                  const Icon = getAccountIcon(account.account_type);

                  return (
                    <article
                      key={account.id}
                      className="overflow-hidden rounded-[var(--radius-2xl)] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-panel)]"
                    >
                      <div
                        className={`${getAccountTone(
                          account.account_type
                        )} px-5 py-5 text-white`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="space-y-2">
                            <span className="inline-flex rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/90">
                              {formatAccountType(account.account_type)}
                            </span>
                            <h2 className="font-display text-2xl font-semibold">
                              {account.name}
                            </h2>
                          </div>
                          <div className="rounded-full bg-white/15 p-3">
                            <Icon className="h-5 w-5" />
                          </div>
                        </div>

                        <div className="mt-10 flex items-end justify-between gap-4">
                          <div>
                            <p className="text-xs uppercase tracking-[0.2em] text-white/70">
                              Available balance
                            </p>
                            <p className="mt-2 font-display text-3xl font-semibold">
                              {formatCurrency(account.available_balance_cents)}
                            </p>
                          </div>
                          <div className="text-right text-xs text-white/75">
                            <p>Account</p>
                            <p className="mt-1 font-mono text-sm tracking-[0.3em] text-white">
                              {maskAccountNumber(account.account_mask)}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="grid gap-4 px-5 py-5 sm:grid-cols-2">
                        <div className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--canvas)] px-4 py-4">
                          <p className="text-xs uppercase tracking-widest text-[var(--muted)]">
                            Status
                          </p>
                          <p className="mt-2 text-sm font-semibold text-[var(--ink)]">
                            {account.status.charAt(0).toUpperCase() +
                              account.status.slice(1)}
                          </p>
                        </div>
                        <div className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--canvas)] px-4 py-4">
                          <p className="text-xs uppercase tracking-widest text-[var(--muted)]">
                            Type
                          </p>
                          <p className="mt-2 text-sm font-semibold text-[var(--ink)]">
                            {formatAccountType(account.account_type)}
                          </p>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {modalOpen &&
        canCreateAccount &&
        typeof document !== "undefined" &&
        createPortal(
          <CreateAccountModal
            onClose={closeModalAndClearParam}
            onCreated={() => {
              closeModalAndClearParam();
              router.refresh();
            }}
          />,
          document.body
        )}
    </>
  );
}
