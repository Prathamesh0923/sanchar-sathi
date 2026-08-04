"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SignInForm() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@sancharsaathi.gov.in");
  const [password, setPassword] = useState("admin123");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/auth/signin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (res.ok) {
      router.push("/overview");
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Could not sign in.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-4">
      <label className="block">
        <span className="text-sm font-medium text-ink">Email</span>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
        />
      </label>
      <label className="block">
        <span className="text-sm font-medium text-ink">Password</span>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
        />
      </label>

      {error && (
        <p role="alert" className="text-sm text-[#d1495b] bg-[#d1495b]/10 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-lg bg-teal-600 text-white font-semibold py-2.5 text-sm hover:bg-teal-700 disabled:opacity-60 transition"
      >
        {busy ? "Signing in…" : "Sign in"}
      </button>

      <div className="rounded-lg bg-white border border-line p-3 text-xs text-muted leading-relaxed">
        <p className="font-semibold text-ink mb-1">Demo sign-ins</p>
        admin@sancharsaathi.gov.in · admin123 — Admin
        <br />
        builder@sancharsaathi.gov.in · builder123 — Builder
        <br />
        operator@sancharsaathi.gov.in · operator123 — Operator
        <br />
        viewer@sancharsaathi.gov.in · viewer123 — Viewer
      </div>
    </form>
  );
}
