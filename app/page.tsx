"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login failed");
        setLoading(false);
        return;
      }
      router.push(data.user.isAdmin ? "/admin" : "/dashboard");
    } catch {
      setError("Something went wrong. Try again.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div
            className="w-14 h-14 rounded-full mx-auto mb-4 flex items-center justify-center"
            style={{ background: "var(--green-deep)" }}
          >
            <span className="text-white font-display text-xl">P</span>
          </div>
          <h1 className="font-display text-2xl" style={{ color: "var(--green-deep)" }}>
            PUMSA Funding Portal
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
            Princeton Muslim Students Association
          </p>
        </div>

        <form onSubmit={handleSubmit} className="card p-6">
          <label htmlFor="code" className="block text-sm font-semibold mb-2">
            Enter your board code
          </label>
          <input
            id="code"
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="e.g. sp1282"
            autoFocus
            className="w-full px-3 py-2 rounded-lg border outline-none focus:ring-2"
            style={{ borderColor: "var(--line)" }}
          />
          {error && (
            <p className="text-sm mt-2" style={{ color: "var(--red)" }}>
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading || !code.trim()}
            className="btn btn-primary w-full py-2.5 mt-4 disabled:opacity-50"
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="text-center text-xs mt-6" style={{ color: "var(--muted)" }}>
          Don&apos;t have a code? Ask your MSA treasurer.
        </p>
      </div>
    </main>
  );
}
