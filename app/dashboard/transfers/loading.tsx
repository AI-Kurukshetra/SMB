export default function TransfersLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <div className="h-3 w-24 rounded bg-[var(--border)]" />
          <div className="h-10 w-52 rounded bg-[var(--border)]" />
          <div className="h-4 w-96 rounded bg-[var(--border)]" />
        </div>
        <div className="h-20 w-40 rounded-[var(--radius-xl)] bg-[var(--border)]/50" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_340px]">
        <div className="card h-[720px] bg-[var(--border)]/40" />
        <div className="card h-[220px] bg-[var(--border)]/40" />
      </div>

      <div className="card h-[340px] bg-[var(--border)]/40" />
    </div>
  );
}
