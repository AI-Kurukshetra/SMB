"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Building2, CreditCard, Landmark, Sparkles } from "lucide-react";
import Link from "next/link";
import type { ApiResponse } from "@/types";

type SetupResponse = {
  accountId: string | null;
  businessId: string;
};

export function BusinessAccountSetupClient() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [legalName, setLegalName] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountType, setAccountType] = useState<"checking" | "savings">(
    "checking"
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const response = await fetch("/api/businesses", {
      body: JSON.stringify({
        accountName,
        accountType,
        displayName,
        legalName,
      }),
      headers: {
        "Content-Type": "application/json",
      },
      method: "POST",
    });

    const result = (await response.json()) as ApiResponse<SetupResponse>;
    setLoading(false);

    if (!response.ok || !result.success) {
      setError(result.error ?? "Unable to create and link the business.");
      return;
    }

    router.push("/dashboard/accounts");
    router.refresh();
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_380px]">
      <div className="card">
        <div className="mb-8">
          <p className="section-label">Accounts Setup</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[var(--ink)]">
            Link a business and open your first account
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-[var(--muted)]">
            Create the business profile that owns your accounts, then provision
            the first checking or savings ledger in the same flow.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {error && (
            <div
              className="rounded-[var(--radius)] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
              role="alert"
            >
              {error}
            </div>
          )}

          <section className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-xl)] bg-[var(--moss-light)] text-[var(--moss)]">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-xl font-semibold text-[var(--ink)]">
                  Business details
                </h2>
                <p className="text-sm text-[var(--muted)]">
                  These details become the owner of all accounts created for
                  this workspace.
                </p>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label
                  htmlFor="displayName"
                  className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
                >
                  Display name
                </label>
                <input
                  id="displayName"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="input-base"
                  placeholder="Acme Studio"
                />
              </div>
              <div>
                <label
                  htmlFor="legalName"
                  className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
                >
                  Legal name
                </label>
                <input
                  id="legalName"
                  type="text"
                  required
                  value={legalName}
                  onChange={(e) => setLegalName(e.target.value)}
                  className="input-base"
                  placeholder="Acme Studio LLC"
                />
              </div>
            </div>
          </section>

          <section className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-xl)] bg-sky-100 text-sky-700">
                <CreditCard className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-xl font-semibold text-[var(--ink)]">
                  First account
                </h2>
                <p className="text-sm text-[var(--muted)]">
                  Set up the primary ledger for operating cash, payroll, or a
                  reserve balance.
                </p>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_220px]">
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
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  className="input-base"
                  placeholder="Operating"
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
            </div>
          </section>

          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={loading} className="btn-primary">
              <Sparkles className="h-4 w-4" />
              {loading ? "Creating..." : "Create business and account"}
            </button>
            <Link href="/dashboard/accounts" className="btn-secondary">
              <ArrowLeft className="h-4 w-4" />
              Back to accounts
            </Link>
          </div>
        </form>
      </div>

      <aside className="card space-y-5">
        <div>
          <p className="section-label">What happens next</p>
          <h2 className="mt-1 font-display text-xl font-semibold text-[var(--ink)]">
            Immediate account access
          </h2>
        </div>

        <div className="space-y-3">
          <div className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--canvas)] px-4 py-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
              <Building2 className="h-4 w-4 text-[var(--moss)]" />
              Business gets linked to your user
            </div>
            <p className="mt-2 text-sm text-[var(--muted)]">
              The new business becomes the active owner for the accounts
              dashboard.
            </p>
          </div>

          <div className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--canvas)] px-4 py-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
              <Landmark className="h-4 w-4 text-[var(--moss)]" />
              First account is opened at a $0.00 balance
            </div>
            <p className="mt-2 text-sm text-[var(--muted)]">
              You can add more checking and savings accounts right from the
              Accounts page after setup.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
