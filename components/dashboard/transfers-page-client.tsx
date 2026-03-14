"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Landmark,
  SendHorizonal,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import type { ApiResponse } from "@/types";

type AccountOption = {
  accountMask: string | null;
  accountType: string;
  availableBalanceCents: number;
  id: string;
  name: string;
};

type RecipientOption = {
  accountMask: string | null;
  bankAddress: string | null;
  bankName: string | null;
  deliveryMethod: "ach" | "wire";
  id: string;
  name: string;
  routingNumber: string | null;
};

type TransferHistoryItem = {
  accountName: string;
  amountCents: number;
  createdAt: string;
  id: string;
  memo: string | null;
  recipientName: string;
  reference: string | null;
  status: "pending" | "completed" | "failed";
  transferType: "ach" | "wire";
};

type TransfersPageClientProps = {
  accounts: AccountOption[];
  businessLinked: boolean;
  businessName: string | null;
  history: TransferHistoryItem[];
  recipients: RecipientOption[];
};

type TransferCreateResponse = {
  recipientId: string | null;
  status: "pending" | "completed" | "failed";
  transferId: string;
};

type Step = 1 | 2 | 3 | 4;
type TransferType = "ach" | "wire";

function formatCurrency(cents: number) {
  return new Intl.NumberFormat("en-US", {
    currency: "USD",
    minimumFractionDigits: 2,
    style: "currency",
  }).format(cents / 100);
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-US", {
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatTransferType(value: TransferType) {
  return value === "ach" ? "ACH" : "Wire";
}

function maskAccount(mask: string | null) {
  return mask ? `**** ${mask}` : "Pending account";
}

function getStatusBadgeClass(status: TransferHistoryItem["status"]) {
  switch (status) {
    case "completed":
      return "badge-green";
    case "failed":
      return "badge-red";
    default:
      return "badge-yellow";
  }
}

function getNextStep(step: Step): Step {
  switch (step) {
    case 1:
      return 2;
    case 2:
      return 3;
    case 3:
      return 4;
    default:
      return 4;
  }
}

function getPreviousStep(step: Step): Step {
  switch (step) {
    case 4:
      return 3;
    case 3:
      return 2;
    case 2:
      return 1;
    default:
      return 1;
  }
}

export function TransfersPageClient({
  accounts,
  businessLinked,
  businessName,
  history,
  recipients,
}: TransfersPageClientProps) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [transferType, setTransferType] = useState<TransferType>("ach");
  const [fromAccountId, setFromAccountId] = useState(accounts[0]?.id ?? "");
  const [recipientMode, setRecipientMode] = useState<"new" | "existing">(
    recipients.length > 0 ? "existing" : "new"
  );
  const [existingRecipientId, setExistingRecipientId] = useState(
    recipients[0]?.id ?? ""
  );
  const [recipientName, setRecipientName] = useState("");
  const [routingNumber, setRoutingNumber] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [bankName, setBankName] = useState("");
  const [bankAddress, setBankAddress] = useState("");
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!fromAccountId && accounts[0]?.id) {
      setFromAccountId(accounts[0].id);
    }
  }, [accounts, fromAccountId]);

  useEffect(() => {
    if (recipients.length === 0) {
      setRecipientMode("new");
      setExistingRecipientId("");
      return;
    }

    if (!recipients.some((recipient) => recipient.id === existingRecipientId)) {
      setExistingRecipientId(recipients[0]?.id ?? "");
    }
  }, [existingRecipientId, recipients]);

  const selectedAccount =
    accounts.find((account) => account.id === fromAccountId) ?? null;
  const selectedRecipient =
    recipients.find((recipient) => recipient.id === existingRecipientId) ?? null;

  function resetDraft() {
    setStep(1);
    setTransferType("ach");
    setFromAccountId(accounts[0]?.id ?? "");
    setRecipientMode(recipients.length > 0 ? "existing" : "new");
    setExistingRecipientId(recipients[0]?.id ?? "");
    setRecipientName("");
    setRoutingNumber("");
    setAccountNumber("");
    setBankName("");
    setBankAddress("");
    setAmount("");
    setMemo("");
  }

  function validateStep(targetStep: Step) {
    if (targetStep >= 2 && !fromAccountId) {
      return "Choose the account to send money from.";
    }

    if (targetStep >= 3) {
      if (recipientMode === "existing" && !existingRecipientId) {
        return "Choose a saved recipient.";
      }

      if (recipientMode === "new") {
        if (!recipientName.trim()) return "Recipient name is required.";
        if (!routingNumber.trim()) return "Routing number is required.";
        if (!accountNumber.trim()) return "Account number is required.";
        if (transferType === "wire" && !bankAddress.trim()) {
          return "Bank address is required for wire transfers.";
        }
      }
    }

    if (targetStep >= 4) {
      if (!amount.trim()) return "Enter the transfer amount.";
      if (!/^\d+(?:\.\d{1,2})?$/.test(amount.trim())) return "Enter a valid amount.";
      if (Number(amount) <= 0) return "Transfer amount must be greater than zero.";
    }

    return null;
  }

  function handleNext() {
    setError(null);
    const nextStep = getNextStep(step);
    const validationError = validateStep(nextStep);

    if (validationError) {
      setError(validationError);
      return;
    }

    setStep(nextStep);
  }

  function handleBack() {
    setError(null);
    setStep(getPreviousStep(step));
  }

  function handleTransferTypeSelect(value: TransferType) {
    setTransferType(value);
    setError(null);
  }

  async function handleSubmit() {
    setError(null);
    setSuccess(null);

    const validationError = validateStep(4);

    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/transfers", {
        body: JSON.stringify({
          amount,
          fromAccountId,
          memo,
          recipient:
            recipientMode === "new"
              ? {
                  accountNumber,
                  bankAddress,
                  bankName,
                  name: recipientName,
                  routingNumber,
                }
              : undefined,
          recipientId: recipientMode === "existing" ? existingRecipientId : null,
          recipientMode,
          transferType,
        }),
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        method: "POST",
      });

      const result = (await response.json()) as ApiResponse<TransferCreateResponse>;
      setLoading(false);

      if (!response.ok || !result.success) {
        setError(result.error ?? "Unable to create the transfer.");
        return;
      }

      setSuccess("Transfer saved successfully.");
      resetDraft();
      router.refresh();
    } catch (err) {
      setLoading(false);
      setError(
        err instanceof Error ? err.message : "Network error. Please try again."
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="section-label">Transfers</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[var(--ink)]">
            Send money
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">
            {businessLinked
              ? `Create ACH or wire transfer instructions for ${
                  businessName ?? "your business"
                }, save recipients for reuse, and review recent transfer activity below.`
              : "Link a business first so transfers can be tied to your business accounts and recipients."}
          </p>
        </div>

        {businessLinked && (
          <div className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-white px-4 py-3 shadow-[var(--shadow-xs)]">
            <p className="stat-label">Saved recipients</p>
            <p className="mt-1 text-2xl font-semibold text-[var(--ink)]">
              {recipients.length}
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Reusable transfer destinations
            </p>
          </div>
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
                Transfers require a linked business and at least one funding
                account. Finish the accounts setup flow first.
              </p>
            </div>
            <Link href="/dashboard/accounts/setup" className="btn-primary">
              <ArrowRight className="h-4 w-4" />
              Link business and create account
            </Link>
          </div>
        </div>
      ) : accounts.length === 0 ? (
        <div className="card overflow-hidden">
          <div className="flex flex-col items-center justify-center gap-4 rounded-[var(--radius-xl)] border border-dashed border-[var(--border-strong)] bg-[var(--canvas)] px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-sky-100 text-sky-700">
              <Wallet className="h-6 w-6" />
            </div>
            <div className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[var(--ink)]">
                No accounts available yet
              </h2>
              <p className="max-w-md text-sm text-[var(--muted)]">
                Add a checking or savings account before creating transfer
                instructions.
              </p>
            </div>
            <Link href="/dashboard/accounts" className="btn-primary">
              <ArrowRight className="h-4 w-4" />
              Go to accounts
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_340px]">
            <div className="card space-y-8">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[1, 2, 3, 4].map((stepNumber) => {
                  const current = step === stepNumber;
                  const complete = step > stepNumber;

                  return (
                    <div
                      key={stepNumber}
                      className={`rounded-[var(--radius-xl)] border px-4 py-3 ${
                        current
                          ? "border-[var(--moss)] bg-[var(--moss-faint)]"
                          : complete
                            ? "border-emerald-200 bg-emerald-50"
                            : "border-[var(--border)] bg-[var(--canvas)]"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold ${
                            current
                              ? "bg-[var(--moss)] text-white"
                              : complete
                                ? "bg-emerald-500 text-white"
                                : "bg-white text-[var(--muted)]"
                          }`}
                        >
                          {complete ? <CheckCircle2 className="h-4 w-4" /> : stepNumber}
                        </div>
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">
                            Step {stepNumber}
                          </p>
                          <p className="text-sm font-medium text-[var(--ink)]">
                            {stepNumber === 1
                              ? "Type"
                              : stepNumber === 2
                                ? "Recipient"
                                : stepNumber === 3
                                  ? "Amount"
                                  : "Review"}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {error && (
                <div
                  className="rounded-[var(--radius)] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
                  role="alert"
                >
                  {error}
                </div>
              )}

              {success && (
                <div
                  className="rounded-[var(--radius)] border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
                  role="status"
                >
                  {success}
                </div>
              )}

              {step === 1 && (
                <section className="space-y-6">
                  <div>
                    <p className="section-label">Transfer setup</p>
                    <h2 className="mt-1 font-display text-2xl font-semibold text-[var(--ink)]">
                      Choose the transfer type
                    </h2>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    {(["ach", "wire"] as const).map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => handleTransferTypeSelect(value)}
                        className={`rounded-[var(--radius-xl)] border p-5 text-left transition-all ${
                          transferType === value
                            ? "border-[var(--moss)] bg-[var(--moss-faint)] shadow-[var(--shadow-soft)]"
                            : "border-[var(--border)] bg-white hover:border-[var(--border-strong)]"
                        }`}
                      >
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[var(--moss)] shadow-[var(--shadow-xs)]">
                          {value === "ach" ? (
                            <Landmark className="h-5 w-5" />
                          ) : (
                            <SendHorizonal className="h-5 w-5" />
                          )}
                        </div>
                        <h3 className="mt-4 font-display text-xl font-semibold text-[var(--ink)]">
                          {formatTransferType(value)}
                        </h3>
                        <p className="mt-2 text-sm text-[var(--muted)]">
                          {value === "ach"
                            ? "Standard bank transfer details for recurring payouts and vendor payments."
                            : "Includes an additional bank address field for wire instructions."}
                        </p>
                      </button>
                    ))}
                  </div>

                  <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_280px]">
                    <div>
                      <label
                        htmlFor="fromAccountId"
                        className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
                      >
                        From account
                      </label>
                      <select
                        id="fromAccountId"
                        value={fromAccountId}
                        onChange={(event) => setFromAccountId(event.target.value)}
                        className="input-base"
                      >
                        {accounts.map((account) => (
                          <option key={account.id} value={account.id}>
                            {account.name} ({account.accountType})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--canvas)] px-4 py-4">
                      <p className="stat-label">Available balance</p>
                      <p className="mt-2 text-2xl font-semibold text-[var(--ink)]">
                        {selectedAccount
                          ? formatCurrency(selectedAccount.availableBalanceCents)
                          : "$0.00"}
                      </p>
                      <p className="mt-2 text-xs text-[var(--muted)]">
                        {selectedAccount
                          ? `${selectedAccount.name} - ${maskAccount(selectedAccount.accountMask)}`
                          : "Choose a funding account"}
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {step === 2 && (
                <section className="space-y-6">
                  <div>
                    <p className="section-label">Recipient</p>
                    <h2 className="mt-1 font-display text-2xl font-semibold text-[var(--ink)]">
                      Enter recipient details
                    </h2>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setRecipientMode("new")}
                      className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                        recipientMode === "new"
                          ? "bg-[var(--moss)] text-white"
                          : "bg-[var(--canvas)] text-[var(--ink)]"
                      }`}
                    >
                      New recipient
                    </button>
                    <button
                      type="button"
                      onClick={() => setRecipientMode("existing")}
                      className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                        recipientMode === "existing"
                          ? "bg-[var(--moss)] text-white"
                          : "bg-[var(--canvas)] text-[var(--ink)]"
                      }`}
                      disabled={recipients.length === 0}
                    >
                      Saved recipient
                    </button>
                  </div>

                  {recipientMode === "existing" && recipients.length > 0 ? (
                    <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_320px]">
                      <div>
                        <label
                          htmlFor="existingRecipient"
                          className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
                        >
                          Saved recipient
                        </label>
                        <select
                          id="existingRecipient"
                          value={existingRecipientId}
                          onChange={(event) => setExistingRecipientId(event.target.value)}
                          className="input-base"
                        >
                          {recipients.map((recipient) => (
                            <option key={recipient.id} value={recipient.id}>
                              {recipient.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--canvas)] px-4 py-4">
                        <p className="stat-label">Saved details</p>
                        <p className="mt-2 text-base font-semibold text-[var(--ink)]">
                          {selectedRecipient?.name ?? "No recipient selected"}
                        </p>
                        <p className="mt-2 text-sm text-[var(--muted)]">
                          {selectedRecipient?.bankName ?? "Bank not provided"}
                        </p>
                        <p className="mt-1 text-xs text-[var(--muted)]">
                          {maskAccount(selectedRecipient?.accountMask ?? null)}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="grid gap-5 md:grid-cols-2">
                      <div>
                        <label
                          htmlFor="recipientName"
                          className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
                        >
                          Recipient name
                        </label>
                        <input
                          id="recipientName"
                          type="text"
                          value={recipientName}
                          onChange={(event) => setRecipientName(event.target.value)}
                          className="input-base"
                          placeholder="Acme Payroll Services"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="bankName"
                          className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
                        >
                          Bank name
                        </label>
                        <input
                          id="bankName"
                          type="text"
                          value={bankName}
                          onChange={(event) => setBankName(event.target.value)}
                          className="input-base"
                          placeholder="First National Bank"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="routingNumber"
                          className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
                        >
                          Routing number
                        </label>
                        <input
                          id="routingNumber"
                          type="text"
                          value={routingNumber}
                          onChange={(event) => setRoutingNumber(event.target.value)}
                          className="input-base"
                          placeholder="021000021"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="accountNumber"
                          className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
                        >
                          Account number
                        </label>
                        <input
                          id="accountNumber"
                          type="text"
                          value={accountNumber}
                          onChange={(event) => setAccountNumber(event.target.value)}
                          className="input-base"
                          placeholder="1234567890"
                        />
                      </div>

                      {transferType === "wire" && (
                        <div className="md:col-span-2">
                          <label
                            htmlFor="bankAddress"
                            className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
                          >
                            Bank address
                          </label>
                          <input
                            id="bankAddress"
                            type="text"
                            value={bankAddress}
                            onChange={(event) => setBankAddress(event.target.value)}
                            className="input-base"
                            placeholder="100 Main St, New York, NY 10001"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </section>
              )}

              {step === 3 && (
                <section className="space-y-6">
                  <div>
                    <p className="section-label">Amount</p>
                    <h2 className="mt-1 font-display text-2xl font-semibold text-[var(--ink)]">
                      Enter the amount and memo
                    </h2>
                  </div>

                  <div className="grid gap-5 md:grid-cols-[220px_minmax(0,1fr)]">
                    <div>
                      <label
                        htmlFor="amount"
                        className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
                      >
                        Amount
                      </label>
                      <input
                        id="amount"
                        type="text"
                        value={amount}
                        onChange={(event) => setAmount(event.target.value)}
                        className="input-base"
                        inputMode="decimal"
                        placeholder="1250.00"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="memo"
                        className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
                      >
                        Memo
                      </label>
                      <input
                        id="memo"
                        type="text"
                        value={memo}
                        onChange={(event) => setMemo(event.target.value)}
                        className="input-base"
                        placeholder="March payroll run"
                      />
                    </div>
                  </div>
                </section>
              )}

              {step === 4 && (
                <section className="space-y-6">
                  <div>
                    <p className="section-label">Review</p>
                    <h2 className="mt-1 font-display text-2xl font-semibold text-[var(--ink)]">
                      Review and confirm
                    </h2>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--canvas)] px-4 py-4">
                      <p className="stat-label">Transfer</p>
                      <p className="mt-2 text-lg font-semibold text-[var(--ink)]">
                        {formatTransferType(transferType)} -{" "}
                        {amount
                          ? formatCurrency(Math.round(Number(amount || 0) * 100))
                          : "$0.00"}
                      </p>
                      <p className="mt-2 text-sm text-[var(--muted)]">
                        From {selectedAccount?.name ?? "No account selected"}
                      </p>
                    </div>

                    <div className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--canvas)] px-4 py-4">
                      <p className="stat-label">Recipient</p>
                      <p className="mt-2 text-lg font-semibold text-[var(--ink)]">
                        {recipientMode === "existing"
                          ? selectedRecipient?.name ?? "No recipient selected"
                          : recipientName || "No recipient entered"}
                      </p>
                      <p className="mt-2 text-sm text-[var(--muted)]">
                        {recipientMode === "existing"
                          ? selectedRecipient?.bankName ?? "Bank not provided"
                          : bankName || "Bank not provided"}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-white">
                    <dl className="divide-y divide-[var(--border)]">
                      <div className="flex items-center justify-between px-4 py-3">
                        <dt className="text-sm text-[var(--muted)]">Routing number</dt>
                        <dd className="text-sm font-medium text-[var(--ink)]">
                          {recipientMode === "existing"
                            ? selectedRecipient?.routingNumber ?? "Not provided"
                            : routingNumber || "Not provided"}
                        </dd>
                      </div>

                      <div className="flex items-center justify-between px-4 py-3">
                        <dt className="text-sm text-[var(--muted)]">Account</dt>
                        <dd className="text-sm font-medium text-[var(--ink)]">
                          {recipientMode === "existing"
                            ? maskAccount(selectedRecipient?.accountMask ?? null)
                            : maskAccount(accountNumber ? accountNumber.slice(-4) : null)}
                        </dd>
                      </div>

                      {transferType === "wire" && (
                        <div className="flex items-center justify-between gap-6 px-4 py-3">
                          <dt className="text-sm text-[var(--muted)]">Bank address</dt>
                          <dd className="text-right text-sm font-medium text-[var(--ink)]">
                            {recipientMode === "existing"
                              ? selectedRecipient?.bankAddress ?? "Not provided"
                              : bankAddress || "Not provided"}
                          </dd>
                        </div>
                      )}

                      <div className="flex items-center justify-between px-4 py-3">
                        <dt className="text-sm text-[var(--muted)]">Memo</dt>
                        <dd className="text-sm font-medium text-[var(--ink)]">
                          {memo || "No memo"}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </section>
              )}

              <div className="flex flex-wrap justify-between gap-3 border-t border-[var(--border)] pt-6">
                <button
                  type="button"
                  onClick={handleBack}
                  className="btn-secondary"
                  disabled={step === 1 || loading}
                >
                  Back
                </button>

                {step < 4 ? (
                  <button type="button" onClick={handleNext} className="btn-primary">
                    Continue
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmit}
                    className="btn-primary"
                    disabled={loading}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {loading ? "Saving..." : "Confirm transfer"}
                  </button>
                )}
              </div>
            </div>

            <aside className="card space-y-5">
              <div>
                <p className="section-label">Transfer notes</p>
                <h2 className="mt-1 font-display text-xl font-semibold text-[var(--ink)]">
                  Stored as transfer instructions
                </h2>
              </div>

              <div className="space-y-3">
                <div className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--canvas)] px-4 py-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
                    <SendHorizonal className="h-4 w-4 text-[var(--moss)]" />
                    No payment gateway connected
                  </div>
                  <p className="mt-2 text-sm text-[var(--muted)]">
                    This flow saves recipients and transfer instructions only.
                    No money movement is triggered yet.
                  </p>
                </div>

                <div className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--canvas)] px-4 py-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
                    <Wallet className="h-4 w-4 text-[var(--moss)]" />
                    Recipients stay reusable
                  </div>
                  <p className="mt-2 text-sm text-[var(--muted)]">
                    Once saved, recipients can be selected again from Step 2.
                  </p>
                </div>
              </div>
            </aside>
          </div>
          <div className="card overflow-hidden p-0">
            <div className="border-b border-[var(--border)] px-6 py-5">
              <p className="section-label">History</p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-[var(--ink)]">
                Recent transfers
              </h2>
            </div>

            {history.length === 0 ? (
              <div className="px-6 py-14 text-center text-sm text-[var(--muted)]">
                No transfers have been saved yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[var(--border)]">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">
                        Date
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">
                        Recipient
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">
                        From account
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">
                        Type
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">
                        Status
                      </th>
                      <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)] bg-white">
                    {history.map((transfer) => (
                      <tr key={transfer.id}>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-[var(--muted)]">
                          {formatDate(transfer.createdAt)}
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-medium text-[var(--ink)]">
                            {transfer.recipientName}
                          </p>
                          <p className="mt-1 text-xs text-[var(--muted)]">
                            {transfer.reference ?? "No reference"}
                          </p>
                        </td>
                        <td className="px-6 py-4 text-sm text-[var(--ink-secondary)]">
                          {transfer.accountName}
                        </td>
                        <td className="px-6 py-4 text-sm font-medium text-[var(--ink)]">
                          {formatTransferType(transfer.transferType)}
                        </td>
                        <td className="px-6 py-4">
                          <span className={getStatusBadgeClass(transfer.status)}>
                            {transfer.status}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-right">
                          <span className="text-sm font-semibold text-[var(--ink)]">
                            {formatCurrency(transfer.amountCents)}
                          </span>
                          <p className="mt-1 text-xs text-[var(--muted)]">
                            {transfer.memo || "No memo"}
                          </p>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
