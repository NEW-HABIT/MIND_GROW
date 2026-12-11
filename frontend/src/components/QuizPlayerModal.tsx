"use client";

import { useRef, useState } from "react";
import { CheckCircle2, HelpCircle, RotateCcw, Sparkles, Trophy, X } from "lucide-react";
import { apiFetch, getChildToken, QuizDetail } from "@/lib/api";

interface QuizResult {
  base_score: number;
  speed_coefficient: number;
  score_percent: number;
  duration_seconds: number;
  passed: boolean;
  xp_earned: number;
  coins_earned: number;
  topic_mastery: number;
  feedback: Array<{ question_id: string; correct: boolean; expected: string; explanation: string }>;
  child: { xp: number; level: number; coins: number };
}

interface Props {
  quiz: QuizDetail;
  onClose: () => void;
  onCompleted: (result: QuizResult) => void;
}

export function QuizPlayerModal({ quiz, onClose, onCompleted }: Props) {
  const startTimeRef = useRef<number>(Date.now());
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showHints, setShowHints] = useState<Record<string, boolean>>({});
  const [hintsUsed, setHintsUsed] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [error, setError] = useState("");

  function toggleHint(qId: string) {
    if (!showHints[qId]) {
      setHintsUsed((c) => c + 1);
      setShowHints((prev) => ({ ...prev, [qId]: true }));
    }
  }

  async function handleSubmit() {
    setError("");
    setSubmitting(true);
    const durationSeconds = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
    try {
      const token = getChildToken();
      const res = await apiFetch<QuizResult>(`/quizzes/${quiz.id}/attempts/`, {
        method: "POST",
        token,
        body: JSON.stringify({
          answers,
          hints_used: hintsUsed,
          duration_seconds: durationSeconds,
        }),
      });
      setResult(res);
      onCompleted(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit quiz.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/50 p-4 backdrop-blur-sm">
      <div className="clay-card relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[32px] p-6 sm:p-8">
        <button
          onClick={onClose}
          aria-label="Close quiz"
          className="absolute right-5 top-5 rounded-full bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-[#6c5ce7]">
          {quiz.is_boss_challenge ? "🔥 Boss Challenge" : "✨ Topic Quiz"} • {quiz.topic_title}
        </div>
        <h2 className="mt-1 text-2xl font-black text-[#1e1b4b]">{quiz.title}</h2>

        {error && (
          <div className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
            {error}
          </div>
        )}

        {!result ? (
          <div className="mt-6 space-y-6">
            {quiz.questions.map((q, idx) => (
              <div key={q.id} className="rounded-3xl bg-[#f6f5ff] p-5">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-base font-black text-[#1e1b4b]">
                    {idx + 1}. {q.prompt}
                  </p>
                  {q.hint && (
                    <button
                      onClick={() => toggleHint(q.id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-extrabold text-[#6c5ce7] shadow-sm"
                    >
                      <HelpCircle className="h-3.5 w-3.5" /> Hint
                    </button>
                  )}
                </div>

                {showHints[q.id] && q.hint && (
                  <p className="mt-2 rounded-2xl bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800">
                    💡 Clue: {q.hint}
                  </p>
                )}

                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {q.options.map((opt) => {
                    const selected = answers[q.id] === opt;
                    return (
                      <button
                        key={opt}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                        className={`rounded-2xl border-2 px-4 py-3 text-left text-sm font-extrabold transition ${
                          selected
                            ? "border-[#6c5ce7] bg-[#edeaff] text-[#5b4cf5]"
                            : "border-transparent bg-white text-slate-700 hover:border-indigo-200"
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <button
              onClick={handleSubmit}
              disabled={submitting || Object.keys(answers).length < quiz.questions.length}
              className="clay-pill flex w-full items-center justify-center gap-2 rounded-full bg-[#6c5ce7] py-3.5 text-base font-extrabold text-white disabled:opacity-50"
            >
              <CheckCircle2 className="h-5 w-5" />
              {submitting ? "Checking Answers..." : "Submit Quiz"}
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            <div
              className={`flex items-center justify-between rounded-3xl p-6 ${
                result.passed ? "bg-emerald-50 text-emerald-950" : "bg-amber-50 text-amber-950"
              }`}
            >
              <div>
                <h3 className="text-2xl font-black">
                  {result.passed ? "Awesome Job! 🎉" : "Good Try! Keep Practicing! 💪"}
                </h3>
                <p className="mt-1 text-sm font-bold">
                  Base Score: {result.base_score}% • Speed Coeff: ×{result.speed_coefficient} • Final:{" "}
                  {result.score_percent}% ({result.duration_seconds}s)
                </p>
                <p className="text-xs font-semibold opacity-80">
                  Topic Mastery: {result.topic_mastery}%
                </p>
                {result.xp_earned > 0 && (
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-black text-[#6c5ce7]">
                    <Sparkles className="h-3.5 w-3.5" /> +{result.xp_earned} XP • +{result.coins_earned} Coins
                  </p>
                )}
              </div>
              <Trophy className="h-12 w-12 text-amber-500" />
            </div>

            <div className="space-y-3">
              {result.feedback.map((f, i) => (
                <div
                  key={f.question_id}
                  className={`rounded-2xl px-4 py-3 text-sm font-semibold ${
                    f.correct ? "bg-emerald-50 text-emerald-900" : "bg-rose-50 text-rose-900"
                  }`}
                >
                  <span className="font-black">Q{i + 1}:</span>{" "}
                  {f.correct ? "Correct!" : `Answer: ${f.expected}.`} {f.explanation}
                </div>
              ))}
            </div>

            <div className="flex gap-3">
              {!result.passed && (
                <button
                  onClick={() => {
                    startTimeRef.current = Date.now();
                    setResult(null);
                    setAnswers({});
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-indigo-200 py-3 text-sm font-extrabold text-[#6c5ce7]"
                >
                  <RotateCcw className="h-4 w-4" /> Try Again
                </button>
              )}
              <button
                onClick={onClose}
                className="clay-pill flex-1 rounded-full bg-[#6c5ce7] py-3 text-sm font-extrabold text-white"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
