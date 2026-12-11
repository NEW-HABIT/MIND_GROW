"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle, FilePlus2, Link2, ShieldAlert } from "lucide-react";
import {
  ActivityItem,
  apiFetch,
  CourseItem,
  getParentToken,
  getStoredParentUser,
  YouTubeVideoItem,
} from "@/lib/api";

export default function AdminCmsPage() {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [topicId, setTopicId] = useState("");
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [activityType, setActivityType] = useState<"video" | "lesson" | "story" | "puzzle" | "game">("lesson");
  const [youtubeInput, setYoutubeInput] = useState("");
  const [resolvedVideo, setResolvedVideo] = useState<YouTubeVideoItem | null>(null);
  const [error, setError] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  const user = getStoredParentUser();
  const isAdmin = user?.role === "admin";

  const loadData = useCallback(async () => {
    const token = getParentToken();
    if (!token) return;
    try {
      const [acts, crs] = await Promise.all([
        apiFetch<ActivityItem[]>("/admin/activities/", { token }),
        apiFetch<CourseItem[]>("/courses/", { token }),
      ]);
      setActivities(acts);
      setCourses(crs);
      const firstTopic = crs[0]?.topics[0]?.id;
      if (firstTopic && !topicId) setTopicId(firstTopic);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Admin privileges required.");
    }
  }, [topicId]);

  useEffect(() => {
    if (isAdmin) loadData();
  }, [isAdmin, loadData]);

  async function handleResolveYouTube() {
    const token = getParentToken();
    if (!token || !youtubeInput.trim()) return;
    setError("");
    try {
      const data = await apiFetch<YouTubeVideoItem>("/youtube/resolve/", {
        method: "POST",
        token,
        body: JSON.stringify({ url_or_id: youtubeInput }),
      });
      setResolvedVideo(data);
      if (!title) setTitle(data.title);
      if (!summary) setSummary(`Curated educational video from ${data.channel}.`);
      setStatusMsg(`Resolved via free oEmbed (${data.source})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid YouTube link.");
    }
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    const token = getParentToken();
    if (!token) return;
    setError("");
    try {
      await apiFetch("/admin/activities/", {
        method: "POST",
        token,
        body: JSON.stringify({
          topic: topicId,
          title,
          summary,
          activity_type: activityType,
          thumbnail_url: resolvedVideo?.thumbnail_url || "/images/jungle-lion.jpg",
          content_data: resolvedVideo
            ? {
                youtube_id: resolvedVideo.youtube_id,
                embed_url: resolvedVideo.embed_url,
                steps: [{ title, body: summary }],
              }
            : { steps: [{ title, body: summary }] },
          status: "in_review",
        }),
      });
      setTitle("");
      setSummary("");
      setYoutubeInput("");
      setResolvedVideo(null);
      setStatusMsg("Created activity in 'in_review' state.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create activity.");
    }
  }

  async function handleStatusChange(id: string, nextStatus: "published" | "archived" | "in_review") {
    const token = getParentToken();
    if (!token) return;
    await apiFetch(`/admin/activities/${id}/`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ status: nextStatus }),
    });
    setStatusMsg(`Updated status to ${nextStatus}.`);
    await loadData();
  }

  const allTopics = courses.flatMap((c) => c.topics);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 md:px-10">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white px-6 py-4 shadow-sm">
          <div>
            <h1 className="text-2xl font-black text-slate-900">Admin Content & Moderation Console</h1>
            <p className="text-sm text-slate-500">
              Author, review, publish, and archive lessons, games, and free YouTube educational videos.
            </p>
          </div>
          <div className="flex gap-3">
            <Link href="/login" className="rounded-full border border-slate-200 px-4 py-2 text-sm font-bold">
              Switch Account
            </Link>
            <Link href="/" className="rounded-full bg-[#6c5ce7] px-5 py-2 text-sm font-bold text-white">
              Home
            </Link>
          </div>
        </header>

        {!isAdmin && (
          <div className="flex items-center gap-3 rounded-2xl bg-amber-50 p-5 text-sm font-bold text-amber-900">
            <ShieldAlert className="h-5 w-5 shrink-0" />
            <span>
              Administrator sign-in required. Go to{" "}
              <Link href="/login" className="underline">
                Sign In
              </Link>{" "}
              and click &quot;Demo Admin CMS&quot;.
            </span>
          </div>
        )}

        {error && <div className="rounded-2xl bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div>}
        {statusMsg && (
          <div className="rounded-2xl bg-emerald-50 p-4 text-sm font-bold text-emerald-700">{statusMsg}</div>
        )}

        {isAdmin && (
          <div className="grid gap-6 lg:grid-cols-3">
            <form onSubmit={handleCreate} className="space-y-4 rounded-3xl bg-white p-6 shadow-sm">
              <h2 className="flex items-center gap-2 text-lg font-black text-slate-900">
                <FilePlus2 className="h-5 w-5 text-[#6c5ce7]" /> New Learning Activity
              </h2>
              <div>
                <label className="block text-xs font-bold text-slate-600">Topic</label>
                <select
                  value={topicId}
                  onChange={(e) => setTopicId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  {allTopics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.subject_title} — {t.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600">Activity Type</label>
                <select
                  value={activityType}
                  onChange={(e) =>
                    setActivityType(e.target.value as "video" | "lesson" | "story" | "puzzle" | "game")
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="video">Educational Video (Free YouTube)</option>
                  <option value="lesson">Lesson</option>
                  <option value="story">Story</option>
                  <option value="puzzle">Puzzle</option>
                  <option value="game">Mini-Game</option>
                </select>
              </div>

              {activityType === "video" && (
                <div className="rounded-2xl bg-indigo-50/70 p-3 space-y-2">
                  <label className="block text-xs font-bold text-indigo-900">
                    YouTube URL or Video ID (No API Key Required)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={youtubeInput}
                      onChange={(e) => setYoutubeInput(e.target.value)}
                      placeholder="https://youtu.be/..."
                      className="flex-1 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleResolveYouTube}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#6c5ce7] px-3 py-1.5 text-xs font-bold text-white"
                    >
                      <Link2 className="h-3.5 w-3.5" /> Resolve
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-600">Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600">Summary / Content</label>
                <textarea
                  required
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-full bg-[#6c5ce7] py-2.5 text-sm font-extrabold text-white"
              >
                Submit for Review
              </button>
            </form>

            <section className="rounded-3xl bg-white p-6 shadow-sm lg:col-span-2">
              <h2 className="text-lg font-black text-slate-900">
                Content Moderation Queue ({activities.length})
              </h2>
              <div className="mt-4 space-y-3">
                {activities.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 p-4"
                  >
                    <div>
                      <span className="text-xs font-extrabold uppercase text-[#6c5ce7]">
                        {a.topic_title} • {a.activity_type} • [{a.status}]
                      </span>
                      <h3 className="text-sm font-black text-slate-900">{a.title}</h3>
                    </div>
                    <div className="flex gap-2">
                      {a.status !== "published" && (
                        <button
                          onClick={() => handleStatusChange(a.id, "published")}
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white"
                        >
                          <CheckCircle className="h-3.5 w-3.5" /> Publish
                        </button>
                      )}
                      {a.status !== "archived" && (
                        <button
                          onClick={() => handleStatusChange(a.id, "archived")}
                          className="rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-bold text-slate-700"
                        >
                          Archive
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
