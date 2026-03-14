export default function StatementsLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="h-4 w-24 animate-pulse rounded bg-slate-200" />
        <div className="h-9 w-72 animate-pulse rounded bg-slate-200" />
        <div className="h-4 w-[28rem] max-w-full animate-pulse rounded bg-slate-200" />
      </div>

      <div className="rounded-[var(--radius-2xl)] border border-[var(--border)] bg-white p-6">
        <div className="h-12 animate-pulse rounded bg-slate-100" />
        <div className="mt-4 h-12 animate-pulse rounded bg-slate-100" />
        <div className="mt-4 h-12 animate-pulse rounded bg-slate-100" />
      </div>
    </div>
  );
}

