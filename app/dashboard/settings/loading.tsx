export default function SettingsLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-32 rounded bg-slate-200/50 dark:bg-slate-600/50" />
      <div className="h-5 w-56 rounded bg-slate-200/50 dark:bg-slate-600/50" />
      <div className="card space-y-4">
        <div className="h-4 w-24 rounded bg-slate-200/50 dark:bg-slate-600/50" />
        <div className="h-5 w-40 rounded bg-slate-200/50 dark:bg-slate-600/50" />
        <div className="h-5 w-48 rounded bg-slate-200/50 dark:bg-slate-600/50" />
      </div>
      <div className="card space-y-4">
        <div className="h-4 w-20 rounded bg-slate-200/50 dark:bg-slate-600/50" />
        <div className="h-5 w-36 rounded bg-slate-200/50 dark:bg-slate-600/50" />
        <div className="h-5 w-44 rounded bg-slate-200/50 dark:bg-slate-600/50" />
      </div>
      <div className="h-4 w-24 rounded bg-slate-200/50 dark:bg-slate-600/50" />
    </div>
  );
}
