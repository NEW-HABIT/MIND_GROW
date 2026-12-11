"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Sparkles } from "lucide-react";
import { apiFetch, saveParentSession, UserAccount } from "@/lib/api";

interface AuthResponse {
  user: UserAccount;
  tokens: { access: string; refresh: string };
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function doLogin(loginEmail: string, loginPassword: string) {
    setError("");
    setLoading(true);
    try {
      const data = await apiFetch<AuthResponse>("/auth/login/", {
        method: "POST",
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      saveParentSession(data.tokens.access, data.user);
      if (data.user.role === "admin") {
        router.push("/admin");
      } else {
        router.push("/profiles");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    doLogin(email, password);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f6f5ff] px-4 py-10">
      <div className="clay-card w-full max-w-md rounded-[32px] p-8">
        <div className="flex items-center gap-2 text-[#6c5ce7]">
          <Lock className="h-5 w-5" />
          <span className="text-xs font-extrabold uppercase tracking-wider">Account Sign In</span>
        </div>
        <h1 className="mt-2 text-2xl font-black text-[#1e1b4b]">Welcome back to MindGrow</h1>

        {error && (
          <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-bold text-slate-700">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#6c5ce7] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#6c5ce7] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="clay-pill w-full rounded-full bg-[#6c5ce7] py-3 text-sm font-extrabold text-white transition hover:brightness-105 disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        {/* Quick Demo Accounts */}
        <div className="mt-6 rounded-2xl bg-[#f6f5ff] p-4">
          <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#6c5ce7]">
            <Sparkles className="h-3.5 w-3.5" /> Quick Launch Demo Accounts
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={() => doLogin("parent@mindgrow.app", "MindGrowParent!2026")}
              className="rounded-xl bg-white py-2 text-xs font-extrabold text-[#1e1b4b] shadow-xs hover:bg-indigo-50"
            >
              Demo Parent (PIN 1234)
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => doLogin("admin@mindgrow.app", "MindGrowAdmin!2026")}
              className="rounded-xl bg-white py-2 text-xs font-extrabold text-[#1e1b4b] shadow-xs hover:bg-indigo-50"
            >
              Demo Admin CMS
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-slate-600">
          New to MindGrow?{" "}
          <Link href="/register" className="font-bold text-[#6c5ce7] hover:underline">
            Create parent account
          </Link>
        </p>
      </div>
    </main>
  );
}
