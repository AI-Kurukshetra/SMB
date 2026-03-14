"use client";

export default function StatementsError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="rounded-[var(--radius-2xl)] border border-red-200 bg-red-50 px-6 py-8">
      <p className="section-label text-red-700">Statements</p>
      <h1 className="mt-1 font-display text-2xl font-semibold text-red-900">
        Unable to load statements
      </h1>
      <p className="mt-2 text-sm text-red-800">
        {error.message || "An unexpected error occurred."}
      </p>
      <button onClick={reset} className="btn-primary mt-6">
        Try again
      </button>
    </div>
  );
}

