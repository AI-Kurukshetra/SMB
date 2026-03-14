"use client";

import { useEffect } from "react";

export default function AccountsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex justify-center py-16">
      <div className="card max-w-md text-center">
        <h2 className="font-display text-xl font-semibold text-[var(--ink)]">
          We couldn&apos;t load your accounts
        </h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Try again to refresh balances and business account data.
        </p>
        <button onClick={reset} className="btn-primary mt-6">
          Retry
        </button>
      </div>
    </div>
  );
}
