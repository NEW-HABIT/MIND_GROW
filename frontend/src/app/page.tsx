"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Play, ShieldCheck, Sparkles, Star } from "lucide-react";
import { FloatingPlaygroundBackdrop, playKidSound } from "@/components/PlayfulEffects";

export default function HomePage() {
  const [heroBounce, setHeroBounce] = useState(0);
  const [starPop, setStarPop] = useState(0);
  const [comingSoonMsg, setComingSoonMsg] = useState("");

  function handleComingSoon(title: string) {
    playKidSound("pop");
    setComingSoonMsg(`"${title}" is coming soon! Tap "ABC Trace" or "Play & Learn Now" to play right now.`);
    setTimeout(() => setComingSoonMsg(""), 3200);
  }

  return (
    <main className="relative min-h-screen overflow-hidden px-4 py-6 md:px-10 md:py-8">
      <FloatingPlaygroundBackdrop />

      <div className="relative z-10 mx-auto max-w-6xl">
        {/* Playful Header */}
        <header className="clay-card flex flex-wrap items-center justify-between gap-4 rounded-[30px] px-6 py-3.5">
          <div className="flex items-center gap-3">
            <motion.div
              whileHover={{ rotate: [0, -10, 10, 0], scale: 1.08 }}
              className="clay-pill flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7c6cf9] to-[#5b4cf5] text-white"
            >
              <Sparkles className="h-5 w-5" />
            </motion.div>
            <div>
              <span className="text-xl font-black tracking-tight text-[#1e1b4b]">MindGrow</span>
              <p className="text-xs font-extrabold text-[#6c5ce7]">Learn. Play. Discover. Grow.</p>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-3">
            <Link
              href="/parent"
              className="rounded-full px-4 py-2 text-sm font-extrabold text-slate-600 transition hover:bg-indigo-50 hover:text-[#6c5ce7]"
            >
              Parent Portal
            </Link>
            <Link
              href="/login"
              className="rounded-full px-5 py-2 text-sm font-extrabold text-[#6c5ce7] transition hover:bg-indigo-50"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="clay-pill rounded-full bg-gradient-to-r from-[#7c6cf9] to-[#635bff] px-6 py-2.5 text-sm font-extrabold text-white transition hover:brightness-105"
            >
              Get Started
            </Link>
          </nav>
        </header>

        {/* Bouncy Hero */}
        <section className="mt-10 grid items-center gap-10 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="space-y-6 lg:col-span-6"
          >
            <motion.span
              animate={{ y: [0, -3, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-100 to-teal-100 px-4 py-1.5 text-xs font-black uppercase tracking-wider text-[#5b4cf5] shadow-xs"
            >
              <ShieldCheck className="h-4 w-4 text-teal-600" /> Ages 5–12 • Safe &amp; Fun Playground
            </motion.span>

            <h1 className="text-4xl font-black leading-[1.12] text-[#1e1b4b] md:text-5xl">
              Ready to learn something{" "}
              <span className="bg-gradient-to-r from-[#6c5ce7] via-[#ec4899] to-[#14b8a6] bg-clip-text text-transparent">
                awesome today?
              </span>
            </h1>

            <p className="max-w-xl text-base font-semibold leading-relaxed text-slate-600 md:text-lg">
              Draw ABCs with 🍎 A for Apple, hop through Math adventures, watch safe kids&apos;
              videos, earn shiny coins &amp; badges, and stay protected with parental controls!
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <motion.div whileHover={{ scale: 1.04, y: -2 }} whileTap={{ scale: 0.96 }}>
                <Link
                  href="/child"
                  onClick={() => playKidSound("sparkle")}
                  className="clay-pill inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#7c6cf9] to-[#5b4cf5] px-7 py-4 text-base font-black text-white"
                >
                  <Play className="h-4 w-4 fill-white" />
                  <span>Play &amp; Learn Now</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </motion.div>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Link
                  href="/register"
                  className="clay-card inline-flex items-center gap-2 rounded-full px-7 py-4 text-base font-extrabold text-[#1e1b4b] transition hover:bg-indigo-50/70"
                >
                  Create Parent Account
                </Link>
              </motion.div>
            </div>
          </motion.div>

          {/* Interactive 3D Showcase Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45 }}
            className="clay-card rounded-[34px] p-6 lg:col-span-6"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#6c5ce7]">
                  Tap the Mascot! 👇
                </p>
                <h2 className="mt-0.5 text-2xl font-black text-[#1e1b4b]">Hi, Champ! 👋</h2>
                <p className="text-sm font-bold text-slate-500">
                  {heroBounce > 0
                    ? `High-five x${heroBounce}! Let's play!`
                    : "3 of 5 daily lessons completed"}
                </p>
              </div>
              <motion.button
                type="button"
                whileHover={{ scale: 1.08, rotate: 4 }}
                whileTap={{ scale: 0.9, rotate: -6 }}
                onClick={() => {
                  playKidSound("pop");
                  setHeroBounce((c) => c + 1);
                }}
                aria-label="Tap hero kid mascot"
                className="rounded-3xl focus:outline-none"
              >
                <img
                  src="/images/hero-kid.jpg"
                  alt="Friendly MindGrow learner waving"
                  className="h-28 w-28 rounded-3xl object-cover shadow-md"
                />
              </motion.button>
            </div>

            {/* Interactive Daily Goal Card */}
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                playKidSound("win");
                setStarPop((s) => s + 1);
              }}
              className="mt-5 flex w-full items-center justify-between gap-4 rounded-[26px] bg-gradient-to-r from-[#7f70f9] via-[#6c5ce7] to-[#5b4cf5] p-5 text-left text-white shadow-xl"
            >
              <div className="flex-1">
                <p className="text-base font-black">
                  Daily Goal {starPop > 0 ? "🌟 Super Star!" : ""}
                </p>
                <p className="text-xs font-semibold text-indigo-100">
                  Tap the star for a surprise chime!
                </p>
                <div className="mt-3 flex items-center gap-3">
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-white/30">
                    <div className="shimmer-bar h-full w-3/5 rounded-full" />
                  </div>
                  <span className="text-xs font-black">3 / 5</span>
                </div>
              </div>
              <motion.img
                key={starPop}
                animate={starPop > 0 ? { rotate: [0, 360], scale: [1, 1.2, 1] } : { y: [0, -5, 0] }}
                transition={
                  starPop > 0
                    ? { duration: 0.6 }
                    : { duration: 2.8, repeat: Infinity, ease: "easeInOut" }
                }
                src="/images/daily-star.jpg"
                alt="Smiling golden star"
                className="h-20 w-20 rounded-2xl object-cover shadow"
              />
            </motion.button>

            {/* Interactive Preview Cards */}
            <div className="mt-5 grid grid-cols-4 gap-2.5">
              <Link href="/child" onClick={() => playKidSound("sparkle")}>
                <motion.div
                  whileHover={{ y: -4, scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  className="relative overflow-hidden rounded-2xl bg-emerald-50 p-1.5 text-center shadow-xs ring-2 ring-emerald-300"
                >
                  <span className="absolute right-2 top-2 rounded-full bg-emerald-500 px-1.5 py-0.5 text-[9px] font-black text-white shadow">
                    Play!
                  </span>
                  <img
                    src="/images/alphabet-abc.jpg"
                    alt="ABC Trace"
                    className="h-16 w-full rounded-xl object-cover sm:h-20"
                  />
                  <p className="mt-1.5 truncate text-[11px] font-black text-[#1e1b4b]">
                    ABC Trace
                  </p>
                </motion.div>
              </Link>

              {[
                { img: "/images/jungle-lion.jpg", title: "Jungle Story" },
                { img: "/images/space-explorer.jpg", title: "Space Quest" },
                { img: "/images/dino-world.jpg", title: "Dino World" },
              ].map((card) => (
                <motion.button
                  type="button"
                  key={card.title}
                  whileHover={{ y: -3, scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => handleComingSoon(card.title)}
                  className="relative overflow-hidden rounded-2xl bg-slate-50 p-1.5 text-center shadow-xs"
                >
                  <span className="absolute right-2 top-2 z-10 rounded-full bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-indigo-950 shadow">
                    Soon
                  </span>
                  <img
                    src={card.img}
                    alt={card.title}
                    className="h-16 w-full rounded-xl object-cover opacity-85 sm:h-20"
                  />
                  <p className="mt-1.5 truncate text-[11px] font-black text-slate-600">
                    {card.title}
                  </p>
                  <p className="text-[9px] font-extrabold text-amber-600">Coming Soon</p>
                </motion.button>
              ))}
            </div>

            {comingSoonMsg && (
              <p className="mt-3 rounded-2xl bg-amber-50 px-3.5 py-2 text-center text-xs font-extrabold text-amber-800">
                🚀 {comingSoonMsg}
              </p>
            )}
          </motion.div>
        </section>

        {/* Bottom 3 Pillars */}
        <section className="mt-12 grid gap-5 md:grid-cols-3">
          {[
            {
              href: "/profiles",
              title: "Child Profiles & Consent",
              desc: "Create age-banded learner profiles and manage verifiable parental consent.",
              icon: Star,
              color: "text-amber-500",
            },
            {
              href: "/child",
              title: "Games, ABCs & Rewards",
              desc: "Trace letters A–Z, play Math & Space games, watch safe videos, and earn badges.",
              icon: Sparkles,
              color: "text-[#6c5ce7]",
            },
            {
              href: "/parent",
              title: "Parent Controls & Insights",
              desc: "PIN-protected progress charts, daily time caps, and full security audit trail.",
              icon: ShieldCheck,
              color: "text-teal-600",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <motion.div key={item.href} whileHover={{ y: -5, scale: 1.01 }}>
                <Link href={item.href} className="clay-card block rounded-[28px] p-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-black text-[#1e1b4b]">{item.title}</h3>
                    <Icon className={`h-6 w-6 ${item.color}`} />
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-600">{item.desc}</p>
                </Link>
              </motion.div>
            );
          })}
        </section>
      </div>
    </main>
  );
}
