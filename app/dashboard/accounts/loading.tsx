export default function AccountsLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <div className="h-3 w-24 rounded bg-[var(--border)]" />
          <div className="h-10 w-56 rounded bg-[var(--border)]" />
          <div className="h-4 w-80 rounded bg-[var(--border)]" />
        </div>
        <div className="h-11 w-40 rounded-[var(--radius)] bg-[var(--border)]" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(280px,0.9fr)]">
        <div className="card h-56 bg-slate-200/40 dark:bg-slate-600/40" />
        <div className="card h-56 bg-slate-200/40 dark:bg-slate-600/40" />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-80 rounded-[var(--radius-2xl)] border border-[var(--border)] bg-slate-200/40 dark:bg-slate-600/40"
          />
        ))}
      </div>
    </div>
  );
}
