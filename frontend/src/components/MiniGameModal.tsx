"use client";

import { useState } from "react";
import { Sparkles, Trophy, X } from "lucide-react";
import { ActivityItem } from "@/lib/api";

interface GameRound {
  prompt: string;
  choices: string[];
  answer: string;
}

const GAME_BANKS: Record<string, GameRound[]> = {
  number_hop: [
    { prompt: "2 + 3 = ?", choices: ["4", "5", "6", "7"], answer: "5" },
    { prompt: "8 − 3 = ?", choices: ["4", "5", "6", "3"], answer: "5" },
    { prompt: "4 + 6 = ?", choices: ["9", "10", "11", "8"], answer: "10" },
  ],
  planet_orbit: [
    { prompt: "Which planet do we live on?", choices: ["Mars", "Earth", "Saturn", "Venus"], answer: "Earth" },
    { prompt: "What gives Earth daylight and warmth?", choices: ["The Moon", "The Sun", "Jupiter", "Comets"], answer: "The Sun" },
    { prompt: "Which planet is famous for bright rings?", choices: ["Saturn", "Mercury", "Earth", "Mars"], answer: "Saturn" },
  ],
  dino_pattern: [
    { prompt: "Complete the pattern: 🟢 🔵 🟢 🔵 ___", choices: ["🟢", "🟡", "🔴", "🟣"], answer: "🟢" },
    { prompt: "Complete the pattern: 2, 4, 6, ___", choices: ["7", "8", "9", "10"], answer: "8" },
    { prompt: "Complete the pattern: ★ ● ★ ● ___", choices: ["▲", "★", "■", "●"], answer: "★" },
  ],
};

interface Props {
  activity: ActivityItem;
  onClose: () => void;
  onComplete: (activityId: string) => Promise<void>;
}

export function MiniGameModal({ activity, onClose, onComplete }: Props) {
  const mode = activity.content_data?.game_mode || "number_hop";
  const rounds = GAME_BANKS[mode] ?? GAME_BANKS.number_hop;

  const [roundIdx, setRoundIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<"correct" | "try" | null>(null);
  const [won, setWon] = useState(false);
  const [saving, setSaving] = useState(false);

  const current = rounds[roundIdx];

  function handlePick(choice: string) {
    if (choice === current.answer) {
      setFeedback("correct");
      const nextScore = score + 1;
      setScore(nextScore);
      setTimeout(() => {
        setFeedback(null);
        if (roundIdx + 1 < rounds.length) {
          setRoundIdx((i) => i + 1);
        } else {
          setWon(true);
        }
      }, 600);
    } else {
      setFeedback("try");
    }
  }

  async function handleClaimWin() {
    setSaving(true);
    try {
      await onComplete(activity.id);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/55 p-4 backdrop-blur-sm">
      <div className="clay-card relative w-full max-w-lg rounded-[32px] p-6 sm:p-8">
        <button
          onClick={onClose}
          aria-label="Close mini-game"
          className="absolute right-5 top-5 rounded-full bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3">
          <img
            src={activity.thumbnail_url || "/images/math-monster.jpg"}
            alt={activity.title}
            className="h-14 w-14 rounded-2xl object-cover shadow"
          />
          <div>
            <span className="text-xs font-extrabold uppercase text-[#6c5ce7]">Playable Mini-Game</span>
            <h2 className="text-xl font-black text-[#1e1b4b]">{activity.title}</h2>
          </div>
        </div>

        {!won ? (
          <div className="mt-6 space-y-5">
            <div className="flex items-center justify-between text-xs font-extrabold text-slate-500">
              <span>
                Round {roundIdx + 1} of {rounds.length}
              </span>
              <span className="text-[#6c5ce7]">Score: {score}</span>
            </div>

            <div className="rounded-3xl bg-gradient-to-br from-[#edeaff] to-[#e0f7f4] p-7 text-center">
              <p className="text-2xl font-black text-[#1e1b4b]">{current.prompt}</p>
            </div>

            {feedback === "correct" && (
              <p className="text-center text-sm font-black text-emerald-600">Great jump! 🌟</p>
            )}
            {feedback === "try" && (
              <p className="text-center text-sm font-black text-amber-600">
                Almost! Give another stone a tap.
              </p>
            )}

            <div className="grid grid-cols-2 gap-3">
              {current.choices.map((c) => (
                <button
                  key={c}
                  onClick={() => handlePick(c)}
                  className="clay-card rounded-2xl py-4 text-xl font-black text-[#1e1b4b] transition hover:-translate-y-0.5 hover:bg-[#edeaff]"
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-5 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-amber-100">
              <Trophy className="h-10 w-10 text-amber-500" />
            </div>
            <h3 className="text-2xl font-black text-[#1e1b4b]">Level Complete!</h3>
            <p className="text-sm font-bold text-slate-600">
              You cleared all {rounds.length} rounds of {activity.title}!
            </p>
            <button
              onClick={handleClaimWin}
              disabled={saving}
              className="clay-pill inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#6c5ce7] py-3.5 text-sm font-extrabold text-white"
            >
              <Sparkles className="h-4 w-4" />
              {saving
                ? "Collecting..."
                : `Collect +${activity.xp_reward} XP & +${activity.coin_reward} Coins`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
