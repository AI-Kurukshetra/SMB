"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type ApiResponse = {
  data: { redirectTo: string } | null;
  error: string | null;
  success: boolean;
};

export default function SignupPage() {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"details" | "otp">("details");

  async function requestOtp() {
    setError(null);
    setNotice(null);
    setLoading(true);

    const response = await fetch("/api/auth/signup/request-otp", {
      body: JSON.stringify({
        email,
        firstName,
        lastName,
        password,
      }),
      headers: {
        "Content-Type": "application/json",
      },
      method: "POST",
    });

    const result = (await response.json()) as ApiResponse;
    setLoading(false);

    if (!response.ok || !result.success) {
      setError(result.error ?? "Unable to send the verification code.");
      return;
    }

    setOtp("");
    setStep("otp");
    setNotice(`We sent a 6-digit verification code to ${email}.`);
  }

  async function handleDetailsSubmit(e: React.FormEvent) {
    e.preventDefault();
    await requestOtp();
  }

  async function handleOtpSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);

    const response = await fetch("/api/auth/signup/verify-otp", {
      body: JSON.stringify({ otp }),
      headers: {
        "Content-Type": "application/json",
      },
      method: "POST",
    });

    const result = (await response.json()) as ApiResponse;
    setLoading(false);

    if (!response.ok || !result.success) {
      setError(result.error ?? "Unable to verify the code.");
      return;
    }

    router.push(result.data?.redirectTo ?? "/auth/login?confirmed=1");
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
              Create your account
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {step === "details"
                ? "Business banking - sign up with your work email."
                : "Enter the verification code we emailed to finish creating your account."}
            </p>
          </div>

          {notice && (
            <div
              className="mb-4 rounded-[var(--radius)] border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200"
              role="status"
            >
              {notice}
            </div>
          )}

          <form
            onSubmit={step === "details" ? handleDetailsSubmit : handleOtpSubmit}
            className="space-y-5"
          >
            {error && (
              <div
                className="rounded-[var(--radius)] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/30 dark:text-red-200"
                role="alert"
              >
                {error}
              </div>
            )}

            {step === "details" ? (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="firstName"
                      className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
                    >
                      First name
                    </label>
                    <input
                      id="firstName"
                      type="text"
                      autoComplete="given-name"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="input-base"
                      placeholder="Jane"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="lastName"
                      className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
                    >
                      Last name
                    </label>
                    <input
                      id="lastName"
                      type="text"
                      autoComplete="family-name"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="input-base"
                      placeholder="Doe"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="email"
                    className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
                  >
                    Work email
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
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input-base"
                    placeholder="At least 6 characters"
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label
                    htmlFor="otp"
                    className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
                  >
                    Verification code
                  </label>
                  <input
                    id="otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="\d{6}"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    className="input-base text-center tracking-[0.35em]"
                    placeholder="123456"
                  />
                </div>
                <div className="rounded-[var(--radius)] border border-[var(--line)] bg-white/70 px-4 py-3 text-sm text-[var(--muted)]">
                  Your Supabase account is created only after this code is verified.
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3"
            >
              {loading
                ? step === "details"
                  ? "Sending code..."
                  : "Verifying code..."
                : step === "details"
                  ? "Send verification code"
                  : "Verify code"}
            </button>
          </form>

          {step === "otp" && (
            <div className="mt-4 flex items-center justify-between text-sm">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setNotice(null);
                  setStep("details");
                }}
                className="link"
              >
                Edit details
              </button>
              <button
                type="button"
                onClick={() => {
                  void requestOtp();
                }}
                className="link"
                disabled={loading}
              >
                Resend code
              </button>
            </div>
          )}

          <p className="mt-6 text-center text-sm text-[var(--muted)]">
            Already have an account?{" "}
            <Link href="/auth/login" className="link">
              Log in
            </Link>
          </p>
        </div>

        <p className="mt-6 text-center text-xs text-[var(--muted)]">
          <Link href="/" className="hover:underline">
            {"<-"} Back to home
          </Link>
        </p>
      </div>
    </div>
  );
}
