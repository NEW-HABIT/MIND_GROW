"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

/** Play a soft, kid-friendly Web Audio chime or pop without external audio files. */
export function playKidSound(type: "pop" | "sparkle" | "win", enabled = true) {
  if (!enabled || typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();

    const notes =
      type === "win"
        ? [523.25, 659.25, 783.99, 1046.5]
        : type === "sparkle"
        ? [659.25, 880]
        : [480, 620];

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type === "pop" ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.06);
      gain.gain.setValueAtTime(0.06, ctx.currentTime + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.06 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.06);
      osc.stop(ctx.currentTime + i * 0.06 + 0.19);
    });
  } catch {
    // Audio optional
  }
}

const FLOATING_SHAPES = [
  { emoji: "⭐", left: "6%", top: "14%", duration: 5.5, delay: 0 },
  { emoji: "✨", left: "88%", top: "18%", duration: 6.2, delay: 0.8 },
  { emoji: "🌈", left: "14%", top: "68%", duration: 7.4, delay: 1.2 },
  { emoji: "🎈", left: "91%", top: "62%", duration: 6.8, delay: 0.4 },
  { emoji: "☁️", left: "48%", top: "8%", duration: 8.5, delay: 1.5 },
  { emoji: "🌟", left: "78%", top: "82%", duration: 5.8, delay: 0.9 },
];

export function FloatingPlaygroundBackdrop({ reducedMotion }: { reducedMotion?: boolean }) {
  if (reducedMotion) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {FLOATING_SHAPES.map((item, idx) => (
        <motion.span
          key={idx}
          style={{ left: item.left, top: item.top }}
          animate={{
            y: [0, -16, 0],
            rotate: [0, 8, -8, 0],
            opacity: [0.35, 0.7, 0.35],
          }}
          transition={{
            duration: item.duration,
            repeat: Infinity,
            delay: item.delay,
            ease: "easeInOut",
          }}
          className="absolute select-none text-2xl sm:text-3xl"
        >
          {item.emoji}
        </motion.span>
      ))}
    </div>
  );
}

const CONFETTI_PIECES = [
  { color: "#6c5ce7", x: -130, y: -120, r: 140 },
  { color: "#f59e0b", x: 110, y: -140, r: -120 },
  { color: "#14b8a6", x: -90, y: -170, r: 90 },
  { color: "#ec4899", x: 140, y: -90, r: 180 },
  { color: "#3b82f6", x: 20, y: -180, r: -90 },
  { color: "#22c55e", x: -160, y: -60, r: 60 },
  { color: "#fbbf24", x: 75, y: -155, r: -160 },
  { color: "#a855f7", x: -45, y: -140, r: 110 },
];

export function CelebrationBurst({
  triggerKey,
  label,
}: {
  triggerKey: number;
  label?: string;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (triggerKey <= 0) return;
    setVisible(true);
    const t = setTimeout(() => setVisible(false), 1600);
    return () => clearTimeout(t);
  }, [triggerKey]);

  return (
    <AnimatePresence>
      {visible && (
        <div
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center"
          aria-hidden="true"
        >
          {CONFETTI_PIECES.map((p, idx) => (
            <motion.div
              key={idx}
              initial={{ x: 0, y: 20, scale: 0.4, opacity: 1, rotate: 0 }}
              animate={{ x: p.x, y: p.y, scale: 1.25, opacity: 0, rotate: p.r }}
              transition={{ duration: 1.15, ease: "easeOut" }}
              style={{ backgroundColor: p.color }}
              className="absolute h-4 w-4 rounded-md shadow-md"
            />
          ))}
          {label && (
            <motion.div
              initial={{ scale: 0.5, y: 20, opacity: 0 }}
              animate={{ scale: 1.08, y: -35, opacity: 1 }}
              exit={{ opacity: 0, y: -70 }}
              transition={{ type: "spring", stiffness: 320, damping: 18 }}
              className="rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-6 py-3 text-lg font-black text-white shadow-2xl"
            >
              🎉 {label}
            </motion.div>
          )}
        </div>
      )}
    </AnimatePresence>
  );
}
