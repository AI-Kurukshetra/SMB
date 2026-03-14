import Link from "next/link";

const features = [
  {
    icon: "🏦",
    title: "Multi-account management",
    desc: "Up to 20 checking accounts to organise your cash flow effortlessly.",
  },
  {
    icon: "⚡",
    title: "Instant transfers",
    desc: "ACH, wire and internal transfers with real-time status tracking.",
  },
  {
    icon: "💳",
    title: "Virtual & physical cards",
    desc: "Issue cards to your team with per-card spending limits.",
  },
  {
    icon: "📊",
    title: "Spending analytics",
    desc: "Categorise expenses automatically and spot trends at a glance.",
  },
  {
    icon: "🤝",
    title: "Team access controls",
    desc: "Role-based permissions so everyone has exactly the access they need.",
  },
  {
    icon: "🔒",
    title: "FDIC-backed security",
    desc: "Banking services via FDIC-insured partner banks. Your funds are protected.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--canvas)]">
      {/* ─── Header ─── */}
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-white/95 backdrop-blur-md shadow-[var(--shadow-xs)]">
        <div className="mx-auto flex h-16 w-full max-w-7xl flex-row items-center px-4 sm:px-6 lg:px-8">
          {/* Logo — hard left */}
          <Link href="/" className="flex shrink-0 items-center gap-2.5 group">
            <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius)] bg-[var(--moss)] text-white text-sm font-bold shadow-sm">
              S
            </span>
            <span className="font-display text-xl font-semibold text-[var(--ink)] group-hover:text-[var(--moss)] transition-colors">
              SMB Banking
            </span>
          </Link>

          {/* Spacer — pushes nav to the far right */}
          <div className="flex-1" />

          {/* Nav buttons — hard right */}
          <nav className="flex shrink-0 items-center gap-3">
            <Link
              href="/auth/login"
              className="inline-flex items-center justify-center rounded-lg border border-[var(--border)] bg-white px-5 py-2 text-sm font-semibold text-[var(--ink)] shadow-sm transition-colors hover:bg-[var(--canvas)] hover:border-[var(--border-strong)] focus:outline-none focus:ring-2 focus:ring-teal-500/30"
            >
              Log in
            </Link>
            <Link
              href="/auth/signup"
              className="inline-flex items-center justify-center rounded-lg bg-[var(--moss)] px-5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--moss-deep)] focus:outline-none focus:ring-2 focus:ring-[var(--moss)] focus:ring-offset-2"
            >
              Sign up free
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* ─── Hero ─── */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#0f172a] via-[#0f766e] to-[#0f172a] py-24 sm:py-36">
          {/* Subtle grid overlay */}
          <div
            className="pointer-events-none absolute inset-0 opacity-10"
            style={{
              backgroundImage:
                "linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)",
              backgroundSize: "48px 48px",
            }}
          />

          <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-[var(--moss-light)] backdrop-blur-sm mb-6">
              Business banking, reimagined
            </span>

            <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl lg:leading-tight">
              Your cash flow can be{" "}
              <span className="text-[var(--moss-light)]">clearer</span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Business banking that puts you in complete control of what you&apos;re
              earning, spending and saving. No hidden fees. No minimums.
              Just clarity.
            </p>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/auth/signup"
                className="rounded-[var(--radius)] bg-[var(--moss)] px-6 py-3 text-sm font-semibold text-white shadow-lg hover:bg-[var(--moss-deep)] transition-all hover:shadow-xl active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-transparent"
              >
                Open a free account →
              </Link>
              <Link
                href="/auth/login"
                className="rounded-[var(--radius)] border border-white/20 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/20 transition-all focus:outline-none"
              >
                Log in
              </Link>
            </div>

            <p className="mt-5 text-xs text-slate-400">
              No credit card required. FDIC-insured partner banks. Member FDIC.
            </p>
          </div>
        </section>

        {/* ─── Stats bar ─── */}
        <section className="border-b border-[var(--border)] bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 divide-x divide-[var(--border)] sm:grid-cols-4">
              {[
                { label: "Businesses served", value: "12,000+" },
                { label: "Transactions processed", value: "$2.4B+" },
                { label: "Accounts opened", value: "85,000+" },
                { label: "Customer rating", value: "4.9 / 5" },
              ].map(({ label, value }) => (
                <div key={label} className="flex flex-col items-center justify-center py-8 px-4 text-center">
                  <p className="font-display text-2xl font-bold text-[var(--ink)] sm:text-3xl">
                    {value}
                  </p>
                  <p className="mt-1 text-xs text-[var(--muted)]">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── Features ─── */}
        <section className="py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="section-label mb-3">Everything you need</p>
              <h2 className="font-display text-3xl font-bold text-[var(--ink)] sm:text-4xl">
                Built for small business
              </h2>
              <p className="mt-4 text-[var(--muted)]">
                From day-to-day payments to long-term savings goals — one
                platform handles it all.
              </p>
            </div>

            <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ icon, title, desc }) => (
                <li
                  key={title}
                  className="group rounded-[var(--radius-xl)] border border-[var(--border)] bg-white p-6 shadow-[var(--shadow-xs)] transition-all hover:border-[var(--moss-light)] hover:shadow-[var(--shadow-card)]"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--moss-faint)] text-2xl mb-4">
                    {icon}
                  </span>
                  <h3 className="font-display text-base font-semibold text-[var(--ink)]">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                    {desc}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ─── CTA strip ─── */}
        <section className="bg-[var(--moss)] py-16">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
              Ready to be on the money?
            </h2>
            <p className="mt-4 text-[var(--moss-light)]">
              Join thousands of small businesses already using SMB Banking.
            </p>
            <Link
              href="/auth/signup"
              className="mt-8 inline-block rounded-[var(--radius)] bg-white px-8 py-3 text-sm font-bold text-[var(--moss-deep)] shadow-lg hover:bg-[var(--canvas)] transition-colors"
            >
              Get started — it&apos;s free
            </Link>
          </div>
        </section>

        {/* ─── Footer ─── */}
        <footer className="border-t border-[var(--border)] bg-white py-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--moss)] text-white text-xs font-bold">
                  S
                </span>
                <span className="font-display text-sm font-semibold text-[var(--ink)]">
                  SMB Banking
                </span>
              </div>
              <p className="text-xs text-[var(--muted)] text-center">
                Financial technology company. Banking services provided by partner banks, Member FDIC.
                FDIC deposit insurance covers the failure of an insured bank.
              </p>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
