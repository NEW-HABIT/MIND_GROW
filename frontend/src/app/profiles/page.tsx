"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Play, Plus, ShieldAlert, ShieldCheck, UserPlus } from "lucide-react";
import {
  AgeBand,
  apiFetch,
  ChildProfile,
  getParentToken,
  saveChildSession,
} from "@/lib/api";

const AVATARS = [
  { id: "astro-kid", label: "Astro Kid" },
  { id: "dino-pal", label: "Dino Explorer" },
  { id: "star-fox", label: "Star Fox" },
  { id: "milo-buddy", label: "Milo Buddy" },
];

export default function ProfilesPage() {
  const router = useRouter();
  const [children, setChildren] = useState<ChildProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [displayName, setDisplayName] = useState("");
  const [ageBand, setAgeBand] = useState<AgeBand>("early_5_7");
  const [avatarId, setAvatarId] = useState("astro-kid");
  const [interestsText, setInterestsText] = useState("Math, Space, Stories");
  const [consentAccepted, setConsentAccepted] = useState(true);

  async function loadChildren() {
    const token = getParentToken();
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const list = await apiFetch<ChildProfile[]>("/children/", { token });
      setChildren(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load child profiles.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadChildren();
  }, []);

  async function handleCreateChild(e: FormEvent) {
    e.preventDefault();
    setError("");
    const token = getParentToken();
    if (!token) {
      router.push("/login");
      return;
    }
    try {
      await apiFetch<ChildProfile>("/children/", {
        method: "POST",
        token,
        body: JSON.stringify({
          display_name: displayName,
          age_band: ageBand,
          avatar_id: avatarId,
          interests: interestsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          consent_accepted: consentAccepted,
        }),
      });
      setDisplayName("");
      await loadChildren();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create child profile.");
    }
  }

  async function handleConsentAction(childId: string, action: "grant" | "withdraw") {
    const token = getParentToken();
    if (!token) return;
    try {
      await apiFetch(`/children/${childId}/consent/`, {
        method: "POST",
        token,
        body: JSON.stringify({ action }),
      });
      await loadChildren();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update consent.");
    }
  }

  async function handleStartChildSession(childId: string) {
    const token = getParentToken();
    if (!token) return;
    try {
      const res = await apiFetch<{ child: ChildProfile; tokens: { access: string } }>(
        `/children/${childId}/select/`,
        { method: "POST", token }
      );
      saveChildSession(res.tokens.access, res.child);
      router.push("/child");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start child session.");
    }
  }

  return (
    <main className="min-h-screen bg-[#f6f4ff] px-4 py-10 md:px-10">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white px-6 py-4 child-card-shadow">
          <div>
            <h1 className="text-2xl font-black text-indigo-950">Child Profiles & Consent</h1>
            <p className="text-sm text-slate-600">
              Create age-banded learner profiles and manage verifiable parental consent.
            </p>
          </div>
          <div className="flex gap-3">
            <Link
              href="/parent"
              className="rounded-full border border-indigo-200 px-5 py-2 text-sm font-bold text-indigo-700 hover:bg-indigo-50"
            >
              Parent Dashboard
            </Link>
            <Link
              href="/"
              className="rounded-full bg-slate-100 px-5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-200"
            >
              Home
            </Link>
          </div>
        </header>

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3 text-sm font-semibold text-red-700">
            {error}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-5">
          {/* Existing Child Profiles */}
          <section className="space-y-4 lg:col-span-3">
            <h2 className="text-lg font-extrabold text-indigo-950">Linked Learners</h2>
            {loading ? (
              <div className="rounded-3xl bg-white p-6 text-sm text-slate-500">Loading profiles...</div>
            ) : children.length === 0 ? (
              <div className="rounded-3xl bg-white p-8 text-center child-card-shadow">
                <p className="text-sm font-semibold text-slate-600">
                  {getParentToken()
                    ? "No child profiles yet. Add your first learner using the form."
                    : "Sign in as a parent to load or create child profiles."}
                </p>
                {!getParentToken() && (
                  <Link
                    href="/login"
                    className="mt-4 inline-block rounded-full bg-indigo-600 px-5 py-2 text-sm font-bold text-white"
                  >
                    Parent Sign In
                  </Link>
                )}
              </div>
            ) : (
              children.map((child) => {
                const granted = child.consent_status === "granted";
                return (
                  <div
                    key={child.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white p-6 child-card-shadow"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-black text-indigo-950">{child.display_name}</h3>
                        <span className="rounded-full bg-indigo-100 px-3 py-0.5 text-xs font-bold text-indigo-700">
                          {child.age_band === "early_5_7" ? "Ages 5–7" : "Ages 8–12"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-semibold text-slate-500">
                        Level {child.level} • {child.xp} XP • {child.coins} Coins
                      </p>
                      <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold">
                        {granted ? (
                          <span className="inline-flex items-center gap-1 text-teal-700">
                            <CheckCircle2 className="h-4 w-4" /> Consent Granted
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-700">
                            <ShieldAlert className="h-4 w-4" /> Consent {child.consent_status}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {granted ? (
                        <>
                          <button
                            onClick={() => handleStartChildSession(child.id)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-5 py-2 text-sm font-extrabold text-white shadow hover:bg-indigo-700"
                          >
                            <Play className="h-4 w-4" /> Launch Child Mode
                          </button>
                          <button
                            onClick={() => handleConsentAction(child.id, "withdraw")}
                            className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
                          >
                            Withdraw Consent
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => handleConsentAction(child.id, "grant")}
                          className="inline-flex items-center gap-1.5 rounded-full bg-teal-600 px-5 py-2 text-sm font-extrabold text-white hover:bg-teal-700"
                        >
                          <ShieldCheck className="h-4 w-4" /> Grant Consent
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </section>

          {/* Create Child Form */}
          <section className="rounded-3xl bg-white p-6 child-card-shadow lg:col-span-2">
            <div className="flex items-center gap-2 text-indigo-700">
              <UserPlus className="h-5 w-5" />
              <h2 className="text-lg font-extrabold">Add Child Profile</h2>
            </div>

            <form onSubmit={handleCreateChild} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600">
                  Child Display Name
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. River"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-600">Age Band</label>
                <select
                  value={ageBand}
                  onChange={(e) => setAgeBand(e.target.value as AgeBand)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                >
                  <option value="early_5_7">Ages 5–7 (Early Learners)</option>
                  <option value="explorer_8_12">Ages 8–12 (Explorers)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-600">Avatar</label>
                <select
                  value={avatarId}
                  onChange={(e) => setAvatarId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                >
                  {AVATARS.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-600">
                  Interests (comma-separated)
                </label>
                <input
                  type="text"
                  value={interestsText}
                  onChange={(e) => setInterestsText(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <label className="flex items-start gap-2.5 rounded-2xl bg-indigo-50 p-3 text-xs font-semibold text-indigo-950">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-indigo-300 text-indigo-600"
                />
                <span>
                  I confirm I am the parent/guardian and grant verifiable parental consent under
                  MindGrow Policy v1.0-2026-12 for minimal learning data processing.
                </span>
              </label>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-indigo-600 py-3 text-sm font-extrabold text-white shadow hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" /> Create Profile
              </button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
