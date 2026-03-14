export default function DashboardLoading() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="h-8 w-48 rounded bg-[var(--border)]" />
      <div className="h-12 w-64 rounded bg-[var(--border)]" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="card h-24 rounded-[var(--radius-lg)] bg-slate-200/50 dark:bg-slate-600/50" />
        ))}
      </div>
      <div className="card h-64 rounded-[var(--radius-lg)] bg-slate-200/50 dark:bg-slate-600/50" />
    </div>
  );
}
