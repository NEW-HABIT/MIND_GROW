"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  Lightbulb,
  Lock,
  Pause,
  Play,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import {
  apiFetch,
  AuditEventItem,
  ChildProfile,
  getParentToken,
  getStoredParentUser,
  ParentChildAnalytics,
  ParentRealtimeAnalyticsPayload,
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

const CHILD_BAR_COLORS = [
  "bg-[#6c5ce7]",
  "bg-teal-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-sky-500",
];

const CHILD_DOT_COLORS = [
  "bg-[#6c5ce7]",
  "bg-teal-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-sky-500",
];

const POLL_INTERVAL_MS = 5000;

function formatRelativeTime(iso: string | null): string {
  if (!iso) return "No activity yet";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 15) return "Just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(iso).toLocaleDateString();
}

export default function ParentDashboardPage() {
  const [pinVerified, setPinVerified] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");

  const [analytics, setAnalytics] = useState<ParentRealtimeAnalyticsPayload | null>(null);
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

  const [isLive, setIsLive] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [feedScope, setFeedScope] = useState<"all" | "selected">("all");

  const loadChildPolicyAndRecs = useCallback(async (token: string, childId: string) => {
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

  const refreshRealtimeData = useCallback(
    async (token: string, activeChildId?: string) => {
      setIsRefreshing(true);
      try {
        const [rtData, kids, logs] = await Promise.all([
          apiFetch<ParentRealtimeAnalyticsPayload>("/parent/analytics/", { token }),
          apiFetch<ChildProfile[]>("/children/", { token }),
          apiFetch<AuditEventItem[]>("/audit/", { token }),
        ]);
        setAnalytics(rtData);
        setChildren(kids);
        setAuditLogs(logs.slice(0, 12));
        setLastUpdated(new Date());

        const targetChildId = activeChildId || (kids.length > 0 ? kids[0].id : "");
        if (!activeChildId && targetChildId) {
          setSelectedChildId(targetChildId);
          await loadChildPolicyAndRecs(token, targetChildId);
        } else if (targetChildId) {
          const [sumData, recData] = await Promise.all([
            apiFetch<UsageSummaryPayload>(`/children/${targetChildId}/usage-summary/`, { token }),
            apiFetch<{ recommendations: RecommendationItem[] }>(
              `/children/${targetChildId}/recommendations/`,
              { token }
            ),
          ]);
          setSummary(sumData);
          setRecs(recData.recommendations);
        }
      } catch {
        // Graceful fallback if signed out or transient network issue
      } finally {
        setIsRefreshing(false);
      }
    },
    [loadChildPolicyAndRecs]
  );

  const loadInitialDashboard = useCallback(
    async (token: string) => {
      setIsRefreshing(true);
      try {
        const [rtData, kids, logs] = await Promise.all([
          apiFetch<ParentRealtimeAnalyticsPayload>("/parent/analytics/", { token }),
          apiFetch<ChildProfile[]>("/children/", { token }),
          apiFetch<AuditEventItem[]>("/audit/", { token }),
        ]);
        setAnalytics(rtData);
        setChildren(kids);
        setAuditLogs(logs.slice(0, 12));
        setLastUpdated(new Date());
        if (kids.length > 0) {
          setSelectedChildId(kids[0].id);
          await loadChildPolicyAndRecs(token, kids[0].id);
        }
      } catch {
        // Graceful fallback if signed out
      } finally {
        setIsRefreshing(false);
      }
    },
    [loadChildPolicyAndRecs]
  );

  useEffect(() => {
    const token = getParentToken();
    if (!token) {
      setPinVerified(true);
      return;
    }
    const storedUser = getStoredParentUser();
    if (storedUser && !storedUser.has_parent_pin) {
      setPinVerified(true);
      void loadInitialDashboard(token);
    }
  }, [loadInitialDashboard]);

  useEffect(() => {
    if (!pinVerified || !isLive) return;
    const token = getParentToken();
    if (!token) return;

    const timer = setInterval(() => {
      void refreshRealtimeData(token, selectedChildId);
    }, POLL_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [pinVerified, isLive, selectedChildId, refreshRealtimeData]);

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
      await loadInitialDashboard(token);
    } catch (err) {
      setPinError(err instanceof Error ? err.message : "Invalid PIN.");
    }
  }

  async function handleChildSwitch(childId: string) {
    setSelectedChildId(childId);
    const token = getParentToken();
    if (token) await loadChildPolicyAndRecs(token, childId);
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
      await refreshRealtimeData(token, selectedChildId);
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

  const selectedChildAnalytics: ParentChildAnalytics | undefined = useMemo(
    () => analytics?.children.find((c) => c.id === selectedChildId) ?? analytics?.children[0],
    [analytics, selectedChildId]
  );

  const visibleFeed = useMemo(() => {
    if (!analytics) return [];
    if (feedScope === "selected" && selectedChildId) {
      return analytics.live_feed.filter((item) => item.child_id === selectedChildId);
    }
    return analytics.live_feed;
  }, [analytics, feedScope, selectedChildId]);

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
            Demo Parent PIN: 1234. Protects screen-time settings, reports &amp; consent.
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

  const familyWeekly = analytics?.weekly_family_usage ?? [
    { date: "1", label: "Tue", total_minutes: 0, by_child: {} },
    { date: "2", label: "Wed", total_minutes: 0, by_child: {} },
    { date: "3", label: "Thu", total_minutes: 0, by_child: {} },
    { date: "4", label: "Fri", total_minutes: 0, by_child: {} },
    { date: "5", label: "Sat", total_minutes: 0, by_child: {} },
    { date: "6", label: "Sun", total_minutes: 0, by_child: {} },
    { date: "7", label: "Mon", total_minutes: 0, by_child: {} },
  ];
  const maxFamilyDayMins = Math.max(30, ...familyWeekly.map((d) => d.total_minutes));
  const analyticsChildren = analytics?.children ?? [];

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 md:px-10">
      <div className="mx-auto max-w-7xl space-y-7">
        {/* Top Header + Live Sync Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] bg-white px-6 py-4 shadow-sm">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-black text-slate-900">
                Parent Real-Time Analytics &amp; Controls
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${
                  isLive
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    isLive ? "animate-pulse bg-emerald-500" : "bg-slate-400"
                  }`}
                />
                {isLive ? "LIVE · 5s" : "PAUSED"}
              </span>
            </div>
            <p className="mt-0.5 text-sm font-medium text-slate-500">
              Track all children in real time, analyze subject mastery, and enforce screen limits.
              {lastUpdated && (
                <span className="ml-2 text-xs font-semibold text-slate-400">
                  Updated {lastUpdated.toLocaleTimeString()}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsLive((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              {isLive ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isLive ? "Pause Live" : "Resume Live"}
            </button>
            <button
              type="button"
              onClick={() => {
                const token = getParentToken();
                if (token) void refreshRealtimeData(token, selectedChildId);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>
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
              Profiles &amp; Consent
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
            (or use Demo Parent PIN `1234`) to inspect live family analytics and save controls.
          </div>
        )}

        {/* Family-Wide Real-Time Overview KPIs */}
        {analytics && (
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-3xl bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase text-slate-400">Active Right Now</p>
                <Radio className="h-4 w-4 text-emerald-500" />
              </div>
              <p className="mt-1.5 text-2xl font-black text-slate-900">
                {analytics.overview.active_now_count} / {analytics.overview.total_children}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">
                Children active in last 5 min
              </p>
            </div>

            <div className="rounded-3xl bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase text-slate-400">Family Screen Time</p>
                <Clock className="h-4 w-4 text-[#6c5ce7]" />
              </div>
              <p className="mt-1.5 text-2xl font-black text-slate-900">
                {analytics.overview.total_minutes_today} /{" "}
                {analytics.overview.total_daily_limit_minutes}m
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">Combined usage today</p>
            </div>

            <div className="rounded-3xl bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase text-slate-400">Overall Quiz Accuracy</p>
                <TrendingUp className="h-4 w-4 text-indigo-600" />
              </div>
              <p className="mt-1.5 text-2xl font-black text-indigo-600">
                {analytics.overview.average_quiz_score}%
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">
                Across all children&apos;s attempts
              </p>
            </div>

            <div className="rounded-3xl bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase text-slate-400">Mastery &amp; Rewards</p>
                <Award className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-1.5 text-2xl font-black text-emerald-600">
                {analytics.overview.total_topics_mastered} topics
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">
                {analytics.overview.total_xp} XP · {analytics.overview.total_badges} badges
              </p>
            </div>
          </section>
        )}

        {/* Overall Children Live Pulse Grid */}
        {analytics && analyticsChildren.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                <Users className="h-5 w-5 text-[#6c5ce7]" />
                All Children Live Tracker
              </h2>
              <span className="text-xs font-semibold text-slate-500">
                Click a child card to inspect details &amp; controls
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {analyticsChildren.map((child, idx) => {
                const isSelected = child.id === selectedChildId;
                const barColor =
                  child.usage_percent >= 100
                    ? "bg-rose-500"
                    : child.usage_percent >= 80
                      ? "bg-amber-500"
                      : "bg-[#6c5ce7]";
                const topAlert = child.alerts[0];

                return (
                  <button
                    key={child.id}
                    type="button"
                    onClick={() => void handleChildSwitch(child.id)}
                    className={`text-left rounded-[26px] bg-white p-5 shadow-sm transition-all hover:shadow-md ${
                      isSelected ? "ring-2 ring-[#6c5ce7]" : "border border-slate-100"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-10 w-10 items-center justify-center rounded-2xl text-sm font-black text-white ${
                            CHILD_BAR_COLORS[idx % CHILD_BAR_COLORS.length]
                          }`}
                        >
                          {child.display_name.slice(0, 2).toUpperCase()}
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-black text-slate-900">
                              {child.display_name}
                            </h3>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                              Lv {child.level}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-slate-500">
                            {child.xp} XP · {child.topics_mastered} mastered · {child.badges_count}{" "}
                            badges
                          </p>
                        </div>
                      </div>

                      {child.is_active_now ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-extrabold text-emerald-700">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                          LIVE{child.current_subject ? ` · ${child.current_subject}` : ""}
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-500">
                          {formatRelativeTime(child.last_active_at)}
                        </span>
                      )}
                    </div>

                    {/* Screen time progress */}
                    <div className="mt-4">
                      <div className="flex justify-between text-xs font-bold text-slate-600">
                        <span>Today&apos;s Screen Time</span>
                        <span>
                          {child.used_minutes_today} / {child.daily_limit_minutes}m (
                          {child.usage_percent}%)
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all ${barColor}`}
                          style={{ width: `${child.usage_percent}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-slate-50 p-2.5 text-center">
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-400">Quiz Avg</p>
                        <p className="text-sm font-black text-indigo-600">
                          {child.average_quiz_score}%
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-400">Pass Rate</p>
                        <p className="text-sm font-black text-emerald-600">
                          {child.quiz_pass_rate}%
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-400">Activities</p>
                        <p className="text-sm font-black text-slate-800">
                          {child.completed_activities_count}
                        </p>
                      </div>
                    </div>

                    {topAlert && (
                      <div
                        className={`mt-3 flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                          topAlert.level === "warning"
                            ? "bg-rose-50 text-rose-700"
                            : topAlert.level === "attention"
                              ? "bg-amber-50 text-amber-800"
                              : topAlert.level === "success"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-indigo-50 text-indigo-800"
                        }`}
                      >
                        {topAlert.level === "success" ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span className="truncate">{topAlert.message}</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Real-Time Analytics Charts + Live Feed */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Family 7-Day Stacked Usage + Subject Mastery */}
          <section className="space-y-6 rounded-[28px] bg-white p-6 shadow-sm lg:col-span-2">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-[#6c5ce7]" />
                  <h2 className="text-lg font-extrabold text-slate-900">
                    7-Day Family Learning Time
                  </h2>
                </div>
                {analyticsChildren.length > 0 && (
                  <div className="flex flex-wrap items-center gap-3">
                    {analyticsChildren.map((c, idx) => (
                      <span
                        key={c.id}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600"
                      >
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            CHILD_DOT_COLORS[idx % CHILD_DOT_COLORS.length]
                          }`}
                        />
                        {c.display_name}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-7 flex h-44 items-end justify-between gap-3">
                {familyWeekly.map((day) => {
                  const totalHeightPct = Math.max(
                    8,
                    Math.round((day.total_minutes / maxFamilyDayMins) * 100)
                  );
                  return (
                    <div key={day.date} className="flex flex-1 flex-col items-center gap-2">
                      <span className="text-xs font-bold text-slate-500">{day.total_minutes}m</span>
                      <div
                        className="flex w-full max-w-[46px] flex-col-reverse overflow-hidden rounded-t-2xl bg-slate-100"
                        style={{ height: `${totalHeightPct}%` }}
                        title={`${day.label}: ${day.total_minutes}m`}
                      >
                        {analyticsChildren.map((child, idx) => {
                          const childMins = day.by_child[child.id] ?? 0;
                          if (childMins <= 0 || day.total_minutes <= 0) return null;
                          const segPct = Math.round((childMins / day.total_minutes) * 100);
                          return (
                            <div
                              key={child.id}
                              className={`w-full transition-all ${
                                CHILD_BAR_COLORS[idx % CHILD_BAR_COLORS.length]
                              }`}
                              style={{ height: `${segPct}%` }}
                              title={`${child.display_name}: ${childMins}m`}
                            />
                          );
                        })}
                      </div>
                      <span className="text-xs font-bold text-slate-600">{day.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Subject Mastery Breakdown */}
            <div className="border-t border-slate-100 pt-5">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#6c5ce7]" />
                <h3 className="text-sm font-extrabold text-slate-900">
                  Overall Subject Mastery &amp; 7-Day Time
                </h3>
              </div>
              {!analytics || analytics.subject_breakdown.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">
                  Subject mastery data appears as children complete topics.
                </p>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {analytics.subject_breakdown.map((subj) => (
                    <div key={subj.subject_slug} className="rounded-2xl bg-slate-50 p-3.5">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-slate-800">{subj.subject}</span>
                        <span className="text-indigo-600">{subj.average_mastery}% mastery</span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-[#6c5ce7] transition-all"
                          style={{ width: `${Math.min(100, subj.average_mastery)}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-[11px] font-medium text-slate-500">
                        {subj.minutes_7d}m this week · {subj.topics_tracked} topic(s) tracked
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Automated Real-Time Insights */}
            {analytics && analytics.insights.length > 0 && (
              <div className="border-t border-slate-100 pt-5">
                <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                  <Lightbulb className="h-4 w-4 text-amber-500" />
                  Real-Time Family Insights
                </h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {analytics.insights.map((ins, i) => (
                    <div
                      key={i}
                      className="rounded-2xl border border-indigo-100 bg-indigo-50/50 px-4 py-3"
                    >
                      <p className="text-xs font-extrabold text-indigo-950">{ins.title}</p>
                      <p className="mt-0.5 text-xs text-slate-600">{ins.body}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Live Activity Feed */}
          <section className="flex flex-col rounded-[28px] bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-emerald-600" />
                <h2 className="text-lg font-extrabold text-slate-900">Live Activity Feed</h2>
              </div>
              <div className="flex rounded-full bg-slate-100 p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setFeedScope("all")}
                  className={`rounded-full px-2.5 py-1 ${
                    feedScope === "all" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setFeedScope("selected")}
                  className={`rounded-full px-2.5 py-1 ${
                    feedScope === "selected"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500"
                  }`}
                >
                  Selected
                </button>
              </div>
            </div>

            <div className="mt-4 max-h-[460px] flex-1 space-y-2.5 overflow-y-auto pr-1">
              {visibleFeed.length === 0 ? (
                <p className="py-8 text-center text-xs font-medium text-slate-500">
                  No recent events recorded yet. Activity appears here in real time.
                </p>
              ) : (
                visibleFeed.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-3 rounded-2xl bg-slate-50 px-3.5 py-2.5"
                  >
                    <span
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
                        item.event_kind === "quiz"
                          ? "bg-indigo-100 text-indigo-700"
                          : item.event_kind === "reward"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {item.event_kind === "quiz" ? (
                        <Sparkles className="h-3.5 w-3.5" />
                      ) : item.event_kind === "reward" ? (
                        <Zap className="h-3.5 w-3.5" />
                      ) : (
                        <Clock className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-extrabold text-slate-900">
                          {item.child_name}
                        </span>
                        <span className="shrink-0 text-[10px] font-semibold text-slate-400">
                          {formatRelativeTime(item.timestamp)}
                        </span>
                      </div>
                      <p className="truncate text-xs font-medium text-slate-700">{item.title}</p>
                      <p className="text-[11px] font-bold text-slate-500">{item.detail}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Selected Child Deep-Dive & Server-Enforced Controls */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Selected Child Recommendations & Export */}
          <section className="rounded-[28px] bg-white p-6 shadow-sm lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                  <Sparkles className="h-5 w-5 text-[#6c5ce7]" />
                  {selectedChildAnalytics
                    ? `${selectedChildAnalytics.display_name}'s Adaptive Next Steps`
                    : "Why MindGrow Recommended Next Steps"}
                </h2>
                <p className="text-xs text-slate-500">
                  Personalized recommendations based on mastery, quiz accuracy, and interests.
                </p>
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

            {recs.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">
                Recommendations appear once a child profile is linked.
              </p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {recs.map((r) => (
                  <li key={r.activity_id} className="rounded-2xl bg-slate-50 px-4 py-3 text-xs">
                    <span className="font-extrabold text-slate-900">{r.activity_title}: </span>
                    <span className="text-slate-600">{r.reason}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Server-Enforced Controls Form */}
          <section className="rounded-[28px] bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-teal-600" />
              <h2 className="text-lg font-extrabold text-slate-900">
                Screen-Time &amp; Content Rules
              </h2>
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
                  <label className="block text-xs font-bold text-slate-600">
                    Start Hour (0–23)
                  </label>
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
                  <p
                    key={i}
                    className="rounded-xl bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-900"
                  >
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
            <h2 className="text-lg font-extrabold text-slate-900">
              Security &amp; Consent Audit Log
            </h2>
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
