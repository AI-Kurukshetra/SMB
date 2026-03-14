"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginPageFallback />}>
      <LoginPageContent />
    </Suspense>
  );
}

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") ?? "/dashboard";
  const confirmed = searchParams.get("confirmed") === "1";
  const authError = searchParams.get("error");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setLoading(false);
    if (signInError) {
      setError(signInError.message);
      return;
    }
    router.push(redirect);
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--canvas)] px-4">
      <div className="w-full max-w-md">
        <div className="card">
          <div className="mb-8">
            <Link
              href="/"
              className="font-display text-lg font-semibold text-[var(--ink)]"
            >
              SMB Banking
            </Link>
            <h1 className="mt-6 font-display text-2xl font-semibold text-[var(--ink)]">
              Log in
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Use your work email and password.
            </p>
          </div>

          {confirmed && (
            <div
              className="rounded-[var(--radius)] border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200"
              role="status"
            >
              Your email is confirmed. You can log in now.
            </div>
          )}

          {!error && authError && (
            <div
              className="mt-4 rounded-[var(--radius)] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/30 dark:text-red-200"
              role="alert"
            >
              {authError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div
                className="rounded-[var(--radius)] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/30 dark:text-red-200"
                role="alert"
              >
                {error}
              </div>
            )}
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-base"
                placeholder="you@company.com"
              />
            </div>
            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-base"
                placeholder="********"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3"
            >
              {loading ? "Signing in..." : "Log in"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[var(--muted)]">
            Don't have an account?{" "}
            <Link href="/auth/signup" className="link">
              Sign up
            </Link>
          </p>
        </div>

        <p className="mt-6 text-center text-xs text-[var(--muted)]">
          <Link href="/" className="hover:underline">
            ← Back to home
          </Link>
        </p>
      </div>
    </div>
  );
}

function LoginPageFallback() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--canvas)] px-4">
      <div className="w-full max-w-md">
        <div className="card">
          <div className="mb-8">
            <div className="h-4 w-24 animate-pulse rounded bg-[var(--surface)]" />
            <div className="mt-6 h-8 w-32 animate-pulse rounded bg-[var(--surface)]" />
            <div className="mt-2 h-4 w-48 animate-pulse rounded bg-[var(--surface)]" />
          </div>
          <div className="space-y-4">
            <div className="h-12 w-full animate-pulse rounded bg-[var(--surface)]" />
            <div className="h-12 w-full animate-pulse rounded bg-[var(--surface)]" />
            <div className="h-12 w-full animate-pulse rounded bg-[var(--surface)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
