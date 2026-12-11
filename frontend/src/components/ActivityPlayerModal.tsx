"use client";

import { useState } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, Sparkles, Volume2, X } from "lucide-react";
import { ActivityItem } from "@/lib/api";
import { speakKidText } from "@/lib/voice";

interface Props {
  activity: ActivityItem;
  audioEnabled: boolean;
  onClose: () => void;
  onComplete: (activityId: string) => Promise<void>;
}

export function ActivityPlayerModal({ activity, audioEnabled, onClose, onComplete }: Props) {
  const steps = activity.content_data?.steps?.length
    ? activity.content_data.steps
    : [{ title: activity.title, body: activity.summary || "Explore this interactive lesson!" }];

  const [stepIdx, setStepIdx] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const current = steps[stepIdx];
  const isLast = stepIdx === steps.length - 1;
  const embedUrl =
    activity.content_data?.embed_url ||
    (activity.content_data?.youtube_id
      ? `https://www.youtube-nocookie.com/embed/${activity.content_data.youtube_id}?rel=0&modestbranding=1`
      : null);

  function speakText(text: string) {
    speakKidText(text, { enabled: true });
  }

  async function handleFinish() {
    setSubmitting(true);
    try {
      await onComplete(activity.id);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/50 p-4 backdrop-blur-sm">
      <div className="clay-card relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[32px] p-6 sm:p-8">
        <button
          onClick={onClose}
          aria-label="Close activity player"
          className="absolute right-5 top-5 rounded-full bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3 pr-10">
          <img
            src={activity.thumbnail_url || "/images/jungle-lion.jpg"}
            alt={activity.title}
            className="h-14 w-14 rounded-2xl object-cover shadow"
          />
          <div>
            <span className="text-xs font-extrabold uppercase text-[#6c5ce7]">
              {activity.topic_title} • {activity.activity_type}
            </span>
            <h2 className="text-xl font-black text-[#1e1b4b]">{activity.title}</h2>
          </div>
        </div>

        {/* Privacy-Enhanced Free YouTube Embed when activity is a Video */}
        {embedUrl && (
          <div className="mt-5 overflow-hidden rounded-3xl bg-black shadow-lg">
            <div className="aspect-video w-full">
              <iframe
                src={embedUrl}
                title={activity.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full border-0"
              />
            </div>
          </div>
        )}

        {/* Step Progress */}
        <div className="mt-5 flex gap-2">
          {steps.map((_, idx) => (
            <div
              key={idx}
              className={`h-2 flex-1 rounded-full ${
                idx <= stepIdx ? "bg-[#6c5ce7]" : "bg-slate-100"
              }`}
            />
          ))}
        </div>

        {/* Content Card */}
        <div className="mt-5 rounded-3xl bg-[#f6f5ff] p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-lg font-black text-[#1e1b4b]">{current.title}</h3>
            {audioEnabled && (
              <button
                onClick={() => speakText(`${current.title}. ${current.body}`)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-extrabold text-[#6c5ce7] shadow-sm hover:bg-indigo-50"
              >
                <Volume2 className="h-4 w-4" /> Listen
              </button>
            )}
          </div>
          <p className="mt-3 text-base font-semibold leading-relaxed text-slate-700">
            {current.body}
          </p>
        </div>

        {/* Footer Controls */}
        <div className="mt-6 flex items-center justify-between">
          <button
            onClick={() => setStepIdx((s) => Math.max(0, s - 1))}
            disabled={stepIdx === 0}
            className="inline-flex items-center gap-1 rounded-full px-4 py-2 text-sm font-extrabold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" /> Back
          </button>

          {!isLast ? (
            <button
              onClick={() => setStepIdx((s) => s + 1)}
              className="clay-pill inline-flex items-center gap-1.5 rounded-full bg-[#6c5ce7] px-6 py-2.5 text-sm font-extrabold text-white"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              onClick={handleFinish}
              disabled={submitting}
              className="clay-pill inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-2.5 text-sm font-extrabold text-white hover:bg-emerald-600 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting
                ? "Saving..."
                : `Finish (+${activity.xp_reward} XP • +${activity.coin_reward} Coins)`}
              <Sparkles className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
