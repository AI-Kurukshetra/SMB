"use client";

import { useEffect } from "react";

export default function AccountsSetupError({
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
          We couldn&apos;t open account setup
        </h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Try again to continue linking your business and opening the first
          account.
        </p>
        <button onClick={reset} className="btn-primary mt-6">
          Retry
        </button>
      </div>
    </div>
  );
}
