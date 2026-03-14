export default function TransactionsLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-48 rounded bg-slate-200/50 dark:bg-slate-600/50" />
      <div className="h-5 w-72 rounded bg-slate-200/50 dark:bg-slate-600/50" />
      <div className="card h-64 rounded-[var(--radius-xl)] bg-slate-200/50 dark:bg-slate-600/50" />
      <div className="h-4 w-24 rounded bg-slate-200/50 dark:bg-slate-600/50" />
    </div>
  );
}
