"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Eraser, Sparkles, Trophy, Volume2, X, ChevronLeft, ChevronRight } from "lucide-react";
import { ActivityItem } from "@/lib/api";
import { speakKidText } from "@/lib/voice";

interface AlphabetEntry {
  letter: string;
  word: string;
  emoji: string;
  color: string;
  bg: string;
}

const ALPHABET_DATA: AlphabetEntry[] = [
  { letter: "A", word: "Apple", emoji: "🍎", color: "#ef4444", bg: "from-rose-100 to-red-50" },
  { letter: "B", word: "Ball", emoji: "⚽", color: "#3b82f6", bg: "from-sky-100 to-blue-50" },
  { letter: "C", word: "Cat", emoji: "🐱", color: "#f59e0b", bg: "from-amber-100 to-orange-50" },
  { letter: "D", word: "Dog", emoji: "🐶", color: "#d97706", bg: "from-orange-100 to-amber-50" },
  { letter: "E", word: "Elephant", emoji: "🐘", color: "#6366f1", bg: "from-indigo-100 to-slate-50" },
  { letter: "F", word: "Fish", emoji: "🐠", color: "#06b6d4", bg: "from-cyan-100 to-sky-50" },
  { letter: "G", word: "Grapes", emoji: "🍇", color: "#8b5cf6", bg: "from-purple-100 to-violet-50" },
  { letter: "H", word: "Hat", emoji: "🎩", color: "#334155", bg: "from-slate-200 to-slate-50" },
  { letter: "I", word: "Ice Cream", emoji: "🍦", color: "#ec4899", bg: "from-pink-100 to-rose-50" },
  { letter: "J", word: "Juice", emoji: "🧃", color: "#f97316", bg: "from-orange-100 to-yellow-50" },
  { letter: "K", word: "Kite", emoji: "🪁", color: "#14b8a6", bg: "from-teal-100 to-emerald-50" },
  { letter: "L", word: "Lion", emoji: "🦁", color: "#eab308", bg: "from-yellow-100 to-amber-50" },
  { letter: "M", word: "Monkey", emoji: "🐒", color: "#b45309", bg: "from-amber-100 to-orange-50" },
  { letter: "N", word: "Nest", emoji: "🪺", color: "#10b981", bg: "from-emerald-100 to-green-50" },
  { letter: "O", word: "Orange", emoji: "🍊", color: "#f97316", bg: "from-orange-100 to-amber-50" },
  { letter: "P", word: "Penguin", emoji: "🐧", color: "#0284c7", bg: "from-sky-100 to-cyan-50" },
  { letter: "Q", word: "Queen", emoji: "👑", color: "#a855f7", bg: "from-purple-100 to-pink-50" },
  { letter: "R", word: "Rocket", emoji: "🚀", color: "#6c5ce7", bg: "from-indigo-100 to-purple-50" },
  { letter: "S", word: "Sun", emoji: "☀️", color: "#eab308", bg: "from-yellow-100 to-orange-50" },
  { letter: "T", word: "Tiger", emoji: "🐯", color: "#ea580c", bg: "from-orange-100 to-amber-50" },
  { letter: "U", word: "Umbrella", emoji: "☂️", color: "#7c3aed", bg: "from-violet-100 to-indigo-50" },
  { letter: "V", word: "Violin", emoji: "🎻", color: "#be123c", bg: "from-rose-100 to-red-50" },
  { letter: "W", word: "Whale", emoji: "🐳", color: "#2563eb", bg: "from-blue-100 to-sky-50" },
  { letter: "X", word: "Xylophone", emoji: "🎶", color: "#0d9488", bg: "from-teal-100 to-cyan-50" },
  { letter: "Y", word: "Yacht", emoji: "⛵", color: "#0ea5e9", bg: "from-sky-100 to-indigo-50" },
  { letter: "Z", word: "Zebra", emoji: "🦓", color: "#475569", bg: "from-slate-200 to-zinc-50" },
];

const BRUSH_COLORS = ["#6c5ce7", "#ef4444", "#14b8a6", "#f59e0b"];

interface Props {
  activity: ActivityItem;
  onClose: () => void;
  onComplete: (activityId: string) => Promise<void>;
}

export function AlphabetTraceGameModal({ activity, onClose, onComplete }: Props) {
  const [index, setIndex] = useState(0);
  const [brushColor, setBrushColor] = useState(BRUSH_COLORS[0]);
  const [coveragePct, setCoveragePct] = useState(0);
  const [successForLetter, setSuccessForLetter] = useState(false);
  const [completedLetters, setCompletedLetters] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);

  const current = ALPHABET_DATA[index];

  const speakPhrase = useCallback((entry: AlphabetEntry) => {
    speakKidText(`${entry.letter} for ${entry.word}!`, { enabled: true });
  }, []);

  const playSuccessChime = useCallback(() => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.08, ctx.currentTime + i * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.09 + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.09);
        osc.stop(ctx.currentTime + i * 0.09 + 0.25);
      });
    } catch {
      // Audio context optional
    }
  }, []);

  const resetCanvasForLetter = useCallback((letter: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw dashed guide letter in background
    ctx.save();
    ctx.font = "900 220px Nunito, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(108, 92, 231, 0.10)";
    ctx.fillText(letter, canvas.width / 2, canvas.height / 2 + 8);
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(108, 92, 231, 0.45)";
    ctx.strokeText(letter, canvas.width / 2, canvas.height / 2 + 8);
    ctx.restore();

    // Build hidden hit-mask canvas with generous stroke width for kid-friendly checking
    if (!maskCanvasRef.current) {
      maskCanvasRef.current = document.createElement("canvas");
    }
    const mask = maskCanvasRef.current;
    mask.width = canvas.width;
    mask.height = canvas.height;
    const mctx = mask.getContext("2d");
    if (mctx) {
      mctx.clearRect(0, 0, mask.width, mask.height);
      mctx.font = "900 220px Nunito, Arial, sans-serif";
      mctx.textAlign = "center";
      mctx.textBaseline = "middle";
      mctx.fillStyle = "#000000";
      mctx.fillText(letter, mask.width / 2, mask.height / 2 + 8);
      mctx.lineWidth = 22;
      mctx.strokeStyle = "#000000";
      mctx.strokeText(letter, mask.width / 2, mask.height / 2 + 8);
    }

    setCoveragePct(0);
    setSuccessForLetter(false);
  }, []);

  useEffect(() => {
    resetCanvasForLetter(current.letter);
    speakPhrase(current);
  }, [current, resetCanvasForLetter, speakPhrase]);

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function evaluateTracing() {
    const canvas = canvasRef.current;
    const mask = maskCanvasRef.current;
    if (!canvas || !mask) return;
    const ctx = canvas.getContext("2d");
    const mctx = mask.getContext("2d");
    if (!ctx || !mctx) return;

    const userData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const maskData = mctx.getImageData(0, 0, mask.width, mask.height).data;

    let maskPixels = 0;
    let matchedPixels = 0;

    // Sample every 4th pixel for fast, smooth checking
    for (let i = 3; i < maskData.length; i += 16) {
      const inMask = maskData[i] > 120;
      // Only count user ink that matches the chosen brush (ignore faint guide alpha <= 45)
      const userInk = userData[i] > 180;
      if (inMask) {
        maskPixels++;
        if (userInk) matchedPixels++;
      }
    }

    if (maskPixels === 0) return;
    const pct = Math.min(100, Math.round((matchedPixels / maskPixels) * 145));
    setCoveragePct(pct);

    if (pct >= 70 && !successForLetter) {
      setSuccessForLetter(true);
      setCompletedLetters((prev) => new Set(prev).add(current.letter));
      playSuccessChime();
      speakPhrase(current);
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    lastPosRef.current = getPoint(e);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!isDrawingRef.current || !lastPosRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const pos = getPoint(e);
    ctx.save();
    ctx.strokeStyle = brushColor;
    ctx.lineWidth = 22;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(lastPosRef.current.x, lastPosRef.current.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    ctx.restore();

    lastPosRef.current = pos;
  }

  function handlePointerUp() {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPosRef.current = null;
    evaluateTracing();
  }

  async function handleClaimReward() {
    if (completedLetters.size < ALPHABET_DATA.length) return;
    setSaving(true);
    try {
      await onComplete(activity.id);
    } finally {
      setSaving(false);
    }
  }

  const allLettersCompleted = completedLetters.size >= ALPHABET_DATA.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/55 p-3 backdrop-blur-sm sm:p-4">
      <div className="clay-card relative max-h-[95vh] w-full max-w-3xl overflow-y-auto rounded-[32px] p-5 sm:p-7">
        <button
          onClick={onClose}
          aria-label="Close Alphabet Game"
          className="absolute right-4 top-4 rounded-full bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pr-10">
          <div>
            <span className="text-xs font-extrabold uppercase text-[#6c5ce7]">
              Alphabet Tracing &amp; Phonics (A–Z)
            </span>
            <h2 className="text-xl font-black text-[#1e1b4b] sm:text-2xl">
              Draw Letter &ldquo;{current.letter}&rdquo; — {current.letter} for {current.word}
            </h2>
          </div>
          <span className="rounded-full bg-amber-100 px-3.5 py-1 text-xs font-black text-amber-800">
            Completed: {completedLetters.size} / 26 Letters
          </span>
        </div>

        {/* A-Z Quick Strip */}
        <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
          {ALPHABET_DATA.map((item, idx) => {
            const done = completedLetters.has(item.letter);
            const active = idx === index;
            return (
              <button
                key={item.letter}
                onClick={() => setIndex(idx)}
                className={`h-8 w-8 shrink-0 rounded-xl text-xs font-black transition ${
                  active
                    ? "clay-pill bg-[#6c5ce7] text-white"
                    : done
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-slate-100 text-slate-600 hover:bg-indigo-50"
                }`}
              >
                {item.letter}
              </button>
            );
          })}
        </div>

        {/* Main Game Area: Drawing Canvas + Picture Reward Card */}
        <div className="mt-5 grid items-center gap-5 md:grid-cols-12">
          {/* Drawing Board */}
          <div className="md:col-span-7">
            <div className="relative overflow-hidden rounded-[28px] border-2 border-indigo-100 bg-white shadow-inner">
              <canvas
                ref={canvasRef}
                width={360}
                height={290}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="h-[260px] w-full touch-none cursor-crosshair sm:h-[290px]"
              />
            </div>

            {/* Brush & Progress Bar */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {BRUSH_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setBrushColor(c)}
                    aria-label={`Select color ${c}`}
                    className={`h-7 w-7 rounded-full border-2 transition ${
                      brushColor === c ? "scale-110 border-slate-900" : "border-white shadow"
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
                <button
                  onClick={() => resetCanvasForLetter(current.letter)}
                  className="ml-1 inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-extrabold text-slate-600 hover:bg-slate-200"
                >
                  <Eraser className="h-3.5 w-3.5" /> Clear
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-600">
                <span>Trace: {coveragePct}%</span>
                <div className="h-2.5 w-24 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all ${
                      successForLetter ? "bg-emerald-500" : "bg-[#6c5ce7]"
                    }`}
                    style={{ width: `${coveragePct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Phonics & Picture Reveal Card (A for Apple!) */}
          <div className="md:col-span-5 space-y-4">
            <div
              className={`flex flex-col items-center justify-center rounded-[28px] bg-gradient-to-br p-6 text-center shadow-sm ${current.bg}`}
            >
              <span
                className={`text-7xl transition-transform duration-300 ${
                  successForLetter ? "scale-125" : "scale-100"
                }`}
              >
                {current.emoji}
              </span>
              <p className="mt-3 text-2xl font-black text-[#1e1b4b]">
                {current.letter} for {current.word}
              </p>
              <p className="mt-1 text-xs font-bold text-slate-600">
                {successForLetter
                  ? `Yay! You drew "${current.letter}" for ${current.word}! 🌟`
                  : `Trace inside the letter "${current.letter}" to unlock!`}
              </p>

              <button
                onClick={() => speakPhrase(current)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#6c5ce7] shadow-sm hover:bg-indigo-50"
              >
                <Volume2 className="h-4 w-4" /> Say &ldquo;{current.letter} for {current.word}&rdquo;
              </button>
            </div>

            {successForLetter && (
              <div className="rounded-2xl bg-emerald-50 p-3 text-center text-xs font-black text-emerald-800">
                <Trophy className="mx-auto mb-1 h-5 w-5 text-amber-500" />
                Great job! +1 Star for &ldquo;{current.letter}&rdquo;
              </div>
            )}

            {/* Navigation & Claim Reward */}
            <div className="flex items-center justify-between gap-2">
              <button
                onClick={() => setIndex((i) => (i - 1 + 26) % 26)}
                className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-4 py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-200"
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </button>

              <button
                onClick={() => setIndex((i) => (i + 1) % 26)}
                className="clay-pill inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[#6c5ce7] px-4 py-2.5 text-xs font-extrabold text-white"
              >
                Next Letter <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {allLettersCompleted && (
              <div className="rounded-2xl bg-amber-50 p-3 text-center text-xs font-black text-amber-900">
                <Trophy className="mx-auto mb-1 h-5 w-5 text-amber-500" />
                All 26 Letters Completed! Claim your reward below! 🎉
              </div>
            )}

            <button
              onClick={handleClaimReward}
              disabled={saving || !allLettersCompleted}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-500 py-3 text-xs font-extrabold text-white shadow hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              {saving
                ? "Saving Reward..."
                : allLettersCompleted
                  ? `Claim +${activity.xp_reward} XP & +${activity.coin_reward} Coins`
                  : `Complete All 26 Letters (${completedLetters.size}/26)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
