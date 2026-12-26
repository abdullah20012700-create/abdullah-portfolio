"use client";

import React, { useCallback, useState } from "react";
import { AlertCircle, KeyRound, Lock, ShieldCheck } from "lucide-react";
import { TurnstileWidget } from "@/components/TurnstileWidget";

export function AdminLoginForm() {
  const [password, setPassword] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [turnstileToken, setTurnstileToken] = useState("");
  const [resetSignal, setResetSignal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleTurnstileVerify = useCallback((token: string) => {
    setTurnstileToken(token);
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, website, turnstileToken }),
      });

      const json = (await response.json()) as {
        authenticated?: boolean;
        error?: string;
      };

      if (!response.ok || !json.authenticated) {
        setError(json.error || "Invalid credentials");
        setResetSignal((s) => s + 1);
        return;
      }

      window.location.reload();
    } catch {
      setError("Network error. Please retry.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="glass-panel w-full max-w-md rounded-3xl p-8 sm:p-10"
      >
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-tealglass-500 to-charcoal-900 text-mist-50 shadow-glass-btn">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-extrabold text-charcoal-900">Owner Sign In</h1>
            <p className="text-xs text-taupe-600">
              Protected HttpOnly session • Rate limited
            </p>
          </div>
        </div>

        {/* Hidden Honeypot Anti-Bot Field */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="admin-website">Leave empty</label>
          <input
            id="admin-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <label
          htmlFor="owner-password"
          className="mb-1.5 block text-sm font-semibold text-charcoal-800"
        >
          Password
        </label>
        <div className="relative">
          <KeyRound
            className="pointer-events-none absolute start-3.5 top-3 h-4 w-4 text-taupe-500"
            aria-hidden="true"
          />
          <input
            id="owner-password"
            type="password"
            required
            autoComplete="current-password"
            placeholder="Enter owner password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="glass-input ps-10"
          />
        </div>

        <div className="mt-4">
          <TurnstileWidget
            onVerify={handleTurnstileVerify}
            resetSignal={resetSignal}
          />
        </div>

        {error ? (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700 ring-1 ring-rose-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={loading || !password}
          className="btn-royal mt-6 w-full"
        >
          <Lock className="h-4 w-4" aria-hidden="true" />
          <span>{loading ? "Verifying..." : "Unlock CMS"}</span>
        </button>
      </form>
    </main>
  );
}
