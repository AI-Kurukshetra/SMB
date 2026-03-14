export default function TeamLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="h-4 w-20 animate-pulse rounded bg-slate-200" />
        <div className="h-9 w-64 animate-pulse rounded bg-slate-200" />
        <div className="h-4 w-96 max-w-full animate-pulse rounded bg-slate-200" />
      </div>

      <div className="rounded-[var(--radius-2xl)] border border-[var(--border)] bg-white p-6">
        <div className="h-10 w-full animate-pulse rounded bg-slate-200" />
        <div className="mt-4 h-10 w-full animate-pulse rounded bg-slate-200" />
        <div className="mt-4 h-10 w-full animate-pulse rounded bg-slate-200" />
      </div>
    </div>
  );
}

