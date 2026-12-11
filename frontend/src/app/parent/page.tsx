"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BarChart3, Bell, Clock, Download, Lock, ShieldCheck, Sparkles } from "lucide-react";
import {
  apiFetch,
  AuditEventItem,
  ChildProfile,
  getParentToken,
  RecommendationItem,
  ScreenPolicyPayload,
  UsageSummaryPayload,
} from "@/lib/api";

const SUBJECT_OPTIONS = [
  { slug: "stories", label: "Stories" },
  { slug: "math", label: "Math" },
  { slug: "science", label: "Science" },
  { slug: "arts", label: "Arts" },
];

export default function ParentDashboardPage() {
  const [pinVerified, setPinVerified] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");

  const [children, setChildren] = useState<ChildProfile[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<string>("");
  const [summary, setSummary] = useState<UsageSummaryPayload | null>(null);
  const [policy, setPolicy] = useState<ScreenPolicyPayload>({
    daily_limit_minutes: 45,
    allowed_start_hour: 0,
    allowed_end_hour: 24,
    rest_reminder_minutes: 15,
    blocked_subject_slugs: [],
  });
  const [recs, setRecs] = useState<RecommendationItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEventItem[]>([]);
  const [saveMsg, setSaveMsg] = useState("");

  const loadChildDetails = useCallback(async (token: string, childId: string) => {
    const [sumData, polData, recData] = await Promise.all([
      apiFetch<UsageSummaryPayload>(`/children/${childId}/usage-summary/`, { token }),
      apiFetch<ScreenPolicyPayload>(`/children/${childId}/settings/`, { token }),
      apiFetch<{ recommendations: RecommendationItem[] }>(`/children/${childId}/recommendations/`, {
        token,
      }),
    ]);
    setSummary(sumData);
    setPolicy(polData);
    setRecs(recData.recommendations);
  }, []);

  const loadDashboard = useCallback(
    async (token: string) => {
      try {
        const [kids, logs] = await Promise.all([
          apiFetch<ChildProfile[]>("/children/", { token }),
          apiFetch<AuditEventItem[]>("/audit/", { token }),
        ]);
        setChildren(kids);
        setAuditLogs(logs.slice(0, 10));
        if (kids.length > 0) {
          setSelectedChildId(kids[0].id);
          await loadChildDetails(token, kids[0].id);
        }
      } catch {
        // Graceful fallback if signed out
      }
    },
    [loadChildDetails]
  );

  useEffect(() => {
    const token = getParentToken();
    if (!token) {
      setPinVerified(true);
    }
  }, []);

  async function handlePinSubmit(e: FormEvent) {
    e.preventDefault();
    setPinError("");
    const token = getParentToken();
    if (!token) {
      setPinVerified(true);
      return;
    }
    try {
      await apiFetch("/auth/verify-pin/", {
        method: "POST",
        token,
        body: JSON.stringify({ pin: pinInput }),
      });
      setPinVerified(true);
      await loadDashboard(token);
    } catch (err) {
      setPinError(err instanceof Error ? err.message : "Invalid PIN.");
    }
  }

  async function handleChildSwitch(childId: string) {
    setSelectedChildId(childId);
    const token = getParentToken();
    if (token) await loadChildDetails(token, childId);
  }

  async function handleSavePolicy(e: FormEvent) {
    e.preventDefault();
    const token = getParentToken();
    if (!token || !selectedChildId) return;
    setSaveMsg("");
    try {
      const updated = await apiFetch<ScreenPolicyPayload>(`/children/${selectedChildId}/settings/`, {
        method: "PATCH",
        token,
        body: JSON.stringify(policy),
      });
      setPolicy(updated);
      await loadDashboard(token);
      setSaveMsg("Saved! Server-side limits updated immediately.");
      setTimeout(() => setSaveMsg(""), 3000);
    } catch (err) {
      setSaveMsg(err instanceof Error ? err.message : "Failed to save policy.");
    }
  }

  async function handleExportData() {
    const token = getParentToken();
    if (!token || !selectedChildId) return;
    const data = await apiFetch<Record<string, unknown>>(`/children/${selectedChildId}/export/`, {
      token,
    });
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mindgrow-child-export-${selectedChildId.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function toggleBlockedSubject(slug: string) {
    setPolicy((prev) => {
      const exists = prev.blocked_subject_slugs.includes(slug);
      return {
        ...prev,
        blocked_subject_slugs: exists
          ? prev.blocked_subject_slugs.filter((s) => s !== slug)
          : [...prev.blocked_subject_slugs, slug],
      };
    });
  }

  if (!pinVerified) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f6f5ff] px-4">
        <div className="clay-card w-full max-w-sm rounded-[32px] p-8">
          <div className="flex items-center gap-2 text-[#6c5ce7]">
            <Lock className="h-5 w-5" />
            <span className="text-xs font-extrabold uppercase tracking-wider">Parental Gate</span>
          </div>
          <h1 className="mt-2 text-xl font-black text-[#1e1b4b]">Enter 4-Digit Parent PIN</h1>
          <p className="mt-1 text-xs font-semibold text-slate-500">
            Demo Parent PIN: 1234. Protects screen-time settings, reports & consent.
          </p>
          {pinError && <p className="mt-3 text-xs font-bold text-red-600">{pinError}</p>}
          <form onSubmit={handlePinSubmit} className="mt-5 space-y-4">
            <input
              type="password"
              inputMode="numeric"
              pattern="\d{4}"
              maxLength={4}
              required
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="••••"
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-center text-lg font-black tracking-[0.5em]"
            />
            <button
              type="submit"
              className="clay-pill w-full rounded-full bg-[#6c5ce7] py-3 text-sm font-extrabold text-white"
            >
              Unlock Parent Dashboard
            </button>
          </form>
        </div>
      </main>
    );
  }

  const weeklyBars = summary?.weekly_usage ?? [
    { date: "1", label: "Tue", minutes: 0 },
    { date: "2", label: "Wed", minutes: 0 },
    { date: "3", label: "Thu", minutes: 0 },
    { date: "4", label: "Fri", minutes: 0 },
    { date: "5", label: "Sat", minutes: 0 },
    { date: "6", label: "Sun", minutes: 0 },
    { date: "7", label: "Mon", minutes: 0 },
  ];
  const maxMins = Math.max(30, ...weeklyBars.map((w) => w.minutes));

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 md:px-10">
      <div className="mx-auto max-w-6xl space-y-7">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] bg-white px-6 py-4 shadow-sm">
          <div>
            <h1 className="text-2xl font-black text-slate-900">Parent Insights & Controls</h1>
            <p className="text-sm font-medium text-slate-500">
              Monitor learning mastery, configure server-enforced screen limits, and review audit logs.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {children.length > 0 && (
              <select
                value={selectedChildId}
                onChange={(e) => handleChildSwitch(e.target.value)}
                className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-bold text-slate-800"
              >
                {children.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.display_name} ({c.consent_status})
                  </option>
                ))}
              </select>
            )}
            <Link
              href="/profiles"
              className="rounded-full border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100"
            >
              Profiles & Consent
            </Link>
            <Link
              href="/child"
              className="rounded-full bg-[#6c5ce7] px-5 py-2 text-sm font-bold text-white"
            >
              Child Mode
            </Link>
          </div>
        </header>

        {!getParentToken() && (
          <div className="rounded-2xl bg-indigo-50 px-5 py-4 text-sm font-bold text-indigo-900">
            Sign in on{" "}
            <Link href="/login" className="underline">
              Parent Sign In
            </Link>{" "}
            (or use Demo Parent PIN `1234`) to inspect live child analytics and save controls.
          </div>
        )}

        {/* KPI Cards */}
        {summary && (
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-3xl bg-white p-5 shadow-sm">
              <p className="text-xs font-bold uppercase text-slate-400">Used Today</p>
              <p className="mt-1 text-2xl font-black text-slate-900">
                {summary.used_minutes_today} / {summary.daily_limit_minutes}m
              </p>
            </div>
            <div className="rounded-3xl bg-white p-5 shadow-sm">
              <p className="text-xs font-bold uppercase text-slate-400">Avg Quiz Score</p>
              <p className="mt-1 text-2xl font-black text-indigo-600">{summary.average_quiz_score}%</p>
            </div>
            <div className="rounded-3xl bg-white p-5 shadow-sm">
              <p className="text-xs font-bold uppercase text-slate-400">Topics Mastered</p>
              <p className="mt-1 text-2xl font-black text-emerald-600">{summary.topics_mastered}</p>
            </div>
            <div className="rounded-3xl bg-white p-5 shadow-sm">
              <p className="text-xs font-bold uppercase text-slate-400">Badges & Items</p>
              <p className="mt-1 text-2xl font-black text-amber-600">{summary.badges_count}</p>
            </div>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Weekly Usage Chart */}
          <section className="rounded-[28px] bg-white p-6 shadow-sm lg:col-span-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-[#6c5ce7]" />
                <h2 className="text-lg font-extrabold text-slate-900">7-Day Learning Time</h2>
              </div>
              {selectedChildId && (
                <button
                  onClick={handleExportData}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" /> Export DPDP Data
                </button>
              )}
            </div>

            <div className="mt-8 flex h-44 items-end justify-between gap-3">
              {weeklyBars.map((item) => (
                <div key={item.date} className="flex flex-1 flex-col items-center gap-2">
                  <span className="text-xs font-bold text-slate-500">{item.minutes}m</span>
                  <div
                    className="w-full max-w-[44px] rounded-t-2xl bg-[#6c5ce7]/85 transition-all"
                    style={{ height: `${Math.max(8, Math.round((item.minutes / maxMins) * 100))}%` }}
                  />
                  <span className="text-xs font-bold text-slate-600">{item.label}</span>
                </div>
              ))}
            </div>

            {/* Parent-Readable Adaptive Recommendations */}
            <div className="mt-8 border-t border-slate-100 pt-5">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <Sparkles className="h-4 w-4 text-[#6c5ce7]" /> Why MindGrow Recommended Next Steps
              </h3>
              {recs.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">Recommendations appear once a child profile is linked.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {recs.map((r) => (
                    <li key={r.activity_id} className="rounded-2xl bg-slate-50 px-4 py-2.5 text-xs">
                      <span className="font-extrabold text-slate-900">{r.activity_title}: </span>
                      <span className="text-slate-600">{r.reason}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Server-Enforced Controls Form */}
          <section className="rounded-[28px] bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-teal-600" />
              <h2 className="text-lg font-extrabold text-slate-900">Screen-Time & Content Rules</h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Enforced on the Django API server across all child endpoints.
            </p>

            <form onSubmit={handleSavePolicy} className="mt-5 space-y-4">
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-700">
                  <span>Daily Limit</span>
                  <span>{policy.daily_limit_minutes} min</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={120}
                  step={5}
                  value={policy.daily_limit_minutes}
                  onChange={(e) =>
                    setPolicy((p) => ({ ...p, daily_limit_minutes: Number(e.target.value) }))
                  }
                  className="mt-2 w-full accent-[#6c5ce7]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600">Start Hour (0–23)</label>
                  <input
                    type="number"
                    min={0}
                    max={23}
                    value={policy.allowed_start_hour}
                    onChange={(e) =>
                      setPolicy((p) => ({ ...p, allowed_start_hour: Number(e.target.value) }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600">End Hour (1–24)</label>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={policy.allowed_end_hour}
                    onChange={(e) =>
                      setPolicy((p) => ({ ...p, allowed_end_hour: Number(e.target.value) }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold"
                  />
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-700">Pause Subject Categories</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {SUBJECT_OPTIONS.map((s) => {
                    const blocked = policy.blocked_subject_slugs.includes(s.slug);
                    return (
                      <button
                        type="button"
                        key={s.slug}
                        onClick={() => toggleBlockedSubject(s.slug)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
                          blocked
                            ? "bg-rose-100 text-rose-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {s.label}: {blocked ? "Paused" : "Allowed"}
                      </button>
                    );
                  })}
                </div>
              </div>

              {saveMsg && <p className="text-xs font-bold text-teal-700">{saveMsg}</p>}

              <button
                type="submit"
                disabled={!selectedChildId}
                className="w-full rounded-full bg-[#6c5ce7] py-2.5 text-sm font-extrabold text-white disabled:opacity-50"
              >
                Save Controls
              </button>
            </form>

            {summary && summary.notifications.length > 0 && (
              <div className="mt-6 space-y-2 border-t border-slate-100 pt-4">
                <p className="flex items-center gap-1.5 text-xs font-extrabold text-slate-700">
                  <Bell className="h-3.5 w-3.5 text-[#6c5ce7]" /> Parent Reminders
                </p>
                {summary.notifications.map((n, i) => (
                  <p key={i} className="rounded-xl bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-900">
                    {n.message}
                  </p>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Audit Trail */}
        <section className="rounded-[28px] bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#6c5ce7]" />
            <h2 className="text-lg font-extrabold text-slate-900">Security & Consent Audit Log</h2>
          </div>

          {auditLogs.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No audit events loaded yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs uppercase text-slate-500">
                    <th className="py-2">Action</th>
                    <th className="py-2">Target</th>
                    <th className="py-2">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 font-bold text-slate-800">{log.action}</td>
                      <td className="py-2.5 text-slate-600">{log.target_type}</td>
                      <td className="py-2.5 text-xs text-slate-500">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
