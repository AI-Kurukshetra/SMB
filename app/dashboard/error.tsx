"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function DashboardError({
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
    <div className="flex flex-col items-center justify-center py-16">
      <div className="card max-w-md text-center">
        <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
          Something went wrong
        </h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          We couldn’t load the dashboard. You can try again or go back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button onClick={reset} className="btn-primary">
            Try again
          </button>
          <Link href="/" className="btn-secondary">
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
