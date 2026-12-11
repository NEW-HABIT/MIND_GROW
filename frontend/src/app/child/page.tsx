"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Coins,
  Flame,
  Gamepad2,
  Gift,
  GraduationCap,
  Home,
  MessageCircle,
  Palette,
  Play,
  Search,
  Shield,
  Sparkles,
  User,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  ActivityItem,
  apiFetch,
  ChildProfile,
  CourseItem,
  getChildToken,
  getStoredActiveChild,
  QuizDetail,
  RecommendationItem,
  RewardsPayload,
  saveChildSession,
  saveParentSession,
  UserAccount,
  YouTubeVideoItem,
} from "@/lib/api";
import { ActivityPlayerModal } from "@/components/ActivityPlayerModal";
import { QuizPlayerModal } from "@/components/QuizPlayerModal";
import { MiniGameModal } from "@/components/MiniGameModal";
import { AlphabetTraceGameModal } from "@/components/AlphabetTraceGameModal";
import { MiloDrawer } from "@/components/MiloDrawer";
import { VoicePickerModal } from "@/components/VoicePickerModal";
import {
  CelebrationBurst,
  FloatingPlaygroundBackdrop,
  playKidSound,
} from "@/components/PlayfulEffects";
import {
  getSavedPersonaId,
  speakKidText,
  VOICE_PERSONAS,
  VoicePersona,
} from "@/lib/voice";

type NavTab = "home" | "learn" | "games" | "rewards" | "profile";

const MOODS = [
  { id: "happy", emoji: "😊", label: "Happy", reply: "Yay! Let's turn smiles into stars today!" },
  { id: "excited", emoji: "🚀", label: "Excited", reply: "Blast off! Ready for a fun game quest?" },
  { id: "curious", emoji: "🤔", label: "Curious", reply: "Great explorers ask big questions! Ask Milo too!" },
  { id: "ready", emoji: "🌟", label: "Super Ready", reply: "Superstar mode ON! Let's earn shiny badges!" },
];

export default function ChildExperiencePage() {
  const [child, setChild] = useState<ChildProfile | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>("home");
  const [filterChip, setFilterChip] = useState<"All" | "video" | "lesson" | "story" | "puzzle" | "game">("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [ytQuery, setYtQuery] = useState("");
  const [ytResults, setYtResults] = useState<YouTubeVideoItem[]>([]);
  const [ytLoading, setYtLoading] = useState(false);

  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [rewards, setRewards] = useState<RewardsPayload | null>(null);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState("");
  const [policyBlockMsg, setPolicyBlockMsg] = useState("");
  const [loading, setLoading] = useState(true);

  // Playful interactive state
  const [selectedMood, setSelectedMood] = useState(MOODS[0]);
  const [mascotTaps, setMascotTaps] = useState(0);
  const [starSpins, setStarSpins] = useState(0);
  const [confettiKey, setConfettiKey] = useState(0);
  const [confettiLabel, setConfettiLabel] = useState("");

  // Interactive modals
  const [openActivity, setOpenActivity] = useState<ActivityItem | null>(null);
  const [openGame, setOpenGame] = useState<ActivityItem | null>(null);
  const [openQuiz, setOpenQuiz] = useState<QuizDetail | null>(null);
  const [showMilo, setShowMilo] = useState(false);
  const [showVoicePicker, setShowVoicePicker] = useState(false);
  const [activePersona, setActivePersona] = useState<VoicePersona>(VOICE_PERSONAS[0]);

  // Accessibility & audio settings (FR-017)
  const [largeText, setLargeText] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [soundEffects, setSoundEffects] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  function showBanner(msg: string, celebrate = false) {
    setToast(msg);
    if (celebrate) {
      playKidSound("win", soundEffects);
      setConfettiLabel(msg);
      setConfettiKey((k) => k + 1);
    }
    setTimeout(() => setToast(""), 3800);
  }

  function speakGreeting(text: string) {
    speakKidText(text, { enabled: audioEnabled, personaId: activePersona.id });
  }

  const loadChildWorkspace = useCallback(async (token: string, activeChild: ChildProfile) => {
    setLoading(true);
    setPolicyBlockMsg("");
    try {
      const [coursesData, recData, rewardsData, progData] = await Promise.all([
        apiFetch<CourseItem[]>("/courses/", { token }),
        apiFetch<{ recommendations: RecommendationItem[] }>(`/children/${activeChild.id}/recommendations/`, {
          token,
        }),
        apiFetch<RewardsPayload>(`/children/${activeChild.id}/rewards/`, { token }),
        apiFetch<{ completed_activity_ids: string[] }>(`/children/${activeChild.id}/progress/`, { token }),
      ]);
      setCourses(coursesData);
      setRecommendations(recData.recommendations);
      setRewards(rewardsData);
      setCompletedIds(new Set(progData.completed_activity_ids));
      const updatedChild = {
        ...activeChild,
        xp: rewardsData.xp,
        level: rewardsData.level,
        coins: rewardsData.coins,
      };
      setChild(updatedChild);
      saveChildSession(token, updatedChild);
    } catch (err) {
      const e = err as Error & { status?: number };
      if (e.status === 403) {
        setPolicyBlockMsg(e.message);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  async function launchDemoSession() {
    playKidSound("sparkle", soundEffects);
    setLoading(true);
    try {
      const auth = await apiFetch<{ user: UserAccount; tokens: { access: string } }>("/auth/login/", {
        method: "POST",
        body: JSON.stringify({
          email: "parent@mindgrow.app",
          password: "MindGrowParent!2026",
        }),
      });
      saveParentSession(auth.tokens.access, auth.user);
      const kids = await apiFetch<ChildProfile[]>("/children/", { token: auth.tokens.access });
      if (kids.length > 0) {
        const sel = await apiFetch<{ child: ChildProfile; tokens: { access: string } }>(
          `/children/${kids[0].id}/select/`,
          { method: "POST", token: auth.tokens.access }
        );
        saveChildSession(sel.tokens.access, sel.child);
        await loadChildWorkspace(sel.tokens.access, sel.child);
        showBanner(`Welcome back, ${sel.child.display_name}!`, true);
      }
    } catch (err) {
      showBanner(err instanceof Error ? err.message : "Could not start demo session.");
      setLoading(false);
    }
  }

  useEffect(() => {
    const savedId = getSavedPersonaId();
    const found = VOICE_PERSONAS.find((p) => p.id === savedId);
    if (found) setActivePersona(found);

    const token = getChildToken();
    const active = getStoredActiveChild();
    if (token && active) {
      setChild(active);
      loadChildWorkspace(token, active);
    } else {
      setLoading(false);
    }
  }, [loadChildWorkspace]);

  const allTopics = courses.flatMap((c) => c.topics);
  const allActivities = allTopics.flatMap((t) => t.activities);
  const allQuizzes = allTopics.flatMap((t) => t.quizzes);

  async function handleLaunchActivity(act: ActivityItem) {
    playKidSound("pop", soundEffects);
    const token = getChildToken();
    if (!token) {
      await launchDemoSession();
      return;
    }
    try {
      const verified = await apiFetch<ActivityItem>(`/activities/${act.id}/`, { token });
      if (verified.activity_type === "game") {
        setOpenGame(verified);
      } else {
        setOpenActivity(verified);
      }
    } catch (err) {
      const e = err as Error & { status?: number };
      if (e.status === 403) {
        setPolicyBlockMsg(e.message);
      } else {
        showBanner(e.message);
      }
    }
  }

  async function handleCompleteActivity(activityId: string) {
    const token = getChildToken();
    if (!token || !child) return;
    const isDynamicYouTube = openActivity?.content_data?.youtube_id === activityId;
    try {
      const res = isDynamicYouTube
        ? await apiFetch<{
            awarded: boolean;
            xp_earned: number;
            coins_earned: number;
            child: { xp: number; level: number; coins: number };
          }>("/youtube/complete/", {
            method: "POST",
            token,
            body: JSON.stringify({
              youtube_id: activityId,
              title: openActivity?.title || "Educational Video",
            }),
          })
        : await apiFetch<{
            awarded: boolean;
            xp_earned: number;
            coins_earned: number;
            child: { xp: number; level: number; coins: number };
          }>(`/activities/${activityId}/complete/`, { method: "POST", token });
      setOpenActivity(null);
      setOpenGame(null);
      if (res.awarded) {
        showBanner(`Awesome! +${res.xp_earned} XP & +${res.coins_earned} Coins!`, true);
      } else {
        showBanner("Great practice! You already earned the first-time bonus.", true);
      }
      await loadChildWorkspace(token, child);
    } catch (err) {
      const e = err as Error & { status?: number };
      setOpenActivity(null);
      setOpenGame(null);
      if (e.status === 403) {
        setPolicyBlockMsg(e.message);
      } else {
        showBanner(e.message);
      }
    }
  }

  async function handleLaunchQuiz(quizId: string) {
    playKidSound("pop", soundEffects);
    const token = getChildToken();
    if (!token) return;
    try {
      const detail = await apiFetch<QuizDetail>(`/quizzes/${quizId}/`, { token });
      setOpenQuiz(detail);
    } catch (err) {
      const e = err as Error & { status?: number };
      if (e.status === 403) {
        setPolicyBlockMsg(e.message);
      } else {
        showBanner(e.message);
      }
    }
  }

  async function handleClaimMission(missionId: string) {
    const token = getChildToken();
    if (!token || !child) return;
    try {
      const res = await apiFetch<{ xp: number; coins: number }>(
        `/children/${child.id}/missions/${missionId}/claim/`,
        { method: "POST", token }
      );
      showBanner(`Mission Claimed! ${res.coins} Coins total!`, true);
      await loadChildWorkspace(token, child);
    } catch (err) {
      showBanner(err instanceof Error ? err.message : "Could not claim mission.");
    }
  }

  async function handleUnlockAvatar(rewardId: string) {
    const token = getChildToken();
    if (!token || !child) return;
    try {
      await apiFetch(`/children/${child.id}/avatar/unlock/`, {
        method: "POST",
        token,
        body: JSON.stringify({ reward_id: rewardId }),
      });
      showBanner("New Avatar Unlocked!", true);
      await loadChildWorkspace(token, child);
    } catch (err) {
      showBanner(err instanceof Error ? err.message : "Could not unlock item.");
    }
  }

  async function handleSearchYouTube() {
    playKidSound("pop", soundEffects);
    const token = getChildToken();
    if (!token) {
      await launchDemoSession();
      return;
    }
    setYtLoading(true);
    try {
      const res = await apiFetch<{ videos: YouTubeVideoItem[] }>(
        `/youtube/search/?q=${encodeURIComponent(ytQuery)}`,
        { token }
      );
      setYtResults(res.videos);
    } catch (err) {
      const e = err as Error & { status?: number };
      if (e.status === 403) setPolicyBlockMsg(e.message);
      else showBanner(e.message);
    } finally {
      setYtLoading(false);
    }
  }

  const displayName = child?.display_name ?? "Champ";
  const coins = rewards?.coins ?? child?.coins ?? 120;
  const level = rewards?.level ?? child?.level ?? 2;
  const xp = rewards?.xp ?? child?.xp ?? 120;

  const filteredActivities = allActivities.filter((a) => {
    const matchesChip = filterChip === "All" || a.activity_type === filterChip;
    const matchesQuery =
      !searchQuery ||
      a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.topic_title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesChip && matchesQuery;
  });

  function switchTab(tab: NavTab) {
    playKidSound("pop", soundEffects);
    setActiveTab(tab);
  }

  return (
    <div
      className={`relative min-h-screen pb-24 md:flex md:pb-0 ${
        highContrast ? "bg-white text-black" : "text-[#1e1b4b]"
      } ${largeText ? "text-lg" : ""}`}
    >
      <FloatingPlaygroundBackdrop reducedMotion={reducedMotion || highContrast} />
      <CelebrationBurst triggerKey={confettiKey} label={confettiLabel} />

      {/* Desktop Left Sidebar */}
      <aside className="relative z-10 hidden w-64 shrink-0 flex-col justify-between border-r border-indigo-100 bg-white/95 px-5 py-7 backdrop-blur md:flex">
        <div>
          <Link href="/" className="flex items-center gap-3 px-2">
            <motion.div
              whileHover={{ rotate: [0, -10, 10, 0] }}
              className="clay-pill flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7c6cf9] to-[#5b4cf5] text-white"
            >
              <Sparkles className="h-5 w-5" />
            </motion.div>
            <div>
              <span className="text-lg font-black text-[#1e1b4b]">MindGrow</span>
              <p className="text-[11px] font-extrabold text-[#6c5ce7]">
                Level {level} • {xp} XP
              </p>
            </div>
          </Link>

          <nav className="mt-8 space-y-2">
            {[
              { id: "home", label: "Home", icon: Home, emoji: "🏠" },
              { id: "learn", label: "Learn", icon: GraduationCap, emoji: "📚" },
              { id: "games", label: "Games", icon: Gamepad2, emoji: "🎮" },
              { id: "rewards", label: "Rewards", icon: Award, emoji: "🏆" },
              { id: "profile", label: "Profile", icon: User, emoji: "😊" },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <motion.button
                  key={item.id}
                  whileHover={{ x: 4 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => switchTab(item.id as NavTab)}
                  className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-sm font-black transition ${
                    active
                      ? "bg-[#edeaff] text-[#5b4cf5] shadow-xs"
                      : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-5 w-5" />
                    <span>{item.label}</span>
                  </span>
                  <span className="text-base">{item.emoji}</span>
                </motion.button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              playKidSound("sparkle", soundEffects);
              setShowMilo(true);
            }}
            className="clay-pill flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#4ecdc4] to-[#2bb3a9] py-3 text-xs font-black text-white"
          >
            <MessageCircle className="h-4 w-4" /> Ask Milo Helper 🤖
          </motion.button>

          <div className="rounded-2xl bg-amber-50 px-4 py-3 text-xs font-extrabold text-amber-800">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5">
                <Coins className="h-4 w-4 text-amber-500" /> Coins
              </span>
              <span className="text-sm font-black">{coins}</span>
            </div>
          </div>

          <Link
            href="/parent"
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-indigo-100 bg-slate-50 py-2.5 text-xs font-extrabold text-slate-600 hover:bg-indigo-50 hover:text-[#5b4cf5]"
          >
            <Shield className="h-4 w-4" /> Parent Controls
          </Link>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="relative z-10 flex-1 px-4 py-6 md:px-10 md:py-8">
        <div className="mx-auto max-w-4xl space-y-6">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 max-w-xs">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search lessons, ABCs, or stories..."
                className="clay-card w-full rounded-full py-2.5 pl-10 pr-4 text-sm font-bold text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6c5ce7]"
              />
            </div>

            <div className="flex items-center gap-2">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => {
                  playKidSound("pop", soundEffects);
                  setShowVoicePicker(true);
                }}
                className="clay-card inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-black text-[#6c5ce7]"
                title="Change fun buddy voice"
              >
                <span>{activePersona.emoji}</span>
                <span className="hidden sm:inline">{activePersona.name}</span>
                <span>🎙️</span>
              </motion.button>

              <button
                onClick={() => setSoundEffects(!soundEffects)}
                aria-label={soundEffects ? "Mute sound effects" : "Enable sound effects"}
                className="clay-card rounded-full p-2.5 text-slate-600 hover:text-[#6c5ce7]"
              >
                {soundEffects ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>

              <motion.div
                whileHover={{ scale: 1.06 }}
                className="clay-card inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-4 py-2 text-sm font-black text-amber-600"
              >
                <Coins className="h-4 w-4 fill-amber-400 text-amber-500" />
                <span>{coins}</span>
              </motion.div>

              <Link
                href="/parent"
                className="clay-card inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold text-slate-600 md:hidden"
              >
                <Shield className="h-4 w-4" /> Parent
              </Link>
            </div>
          </div>

          {/* Demo Quick-Start Banner */}
          {!child && !loading && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="clay-card flex flex-wrap items-center justify-between gap-4 rounded-[28px] border-2 border-[#6c5ce7]/25 bg-gradient-to-r from-indigo-50 to-purple-50 p-5"
            >
              <div>
                <h2 className="text-base font-black text-[#1e1b4b]">
                  🚀 Ready to play with live lessons, ABC drawing, games &amp; rewards?
                </h2>
                <p className="text-xs font-bold text-slate-600">
                  Start the demo learner session in one click!
                </p>
              </div>
              <div className="flex gap-2.5">
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={launchDemoSession}
                  className="clay-pill rounded-full bg-[#6c5ce7] px-5 py-2.5 text-xs font-black text-white"
                >
                  Start Demo Session (Champ)
                </motion.button>
                <Link
                  href="/login"
                  className="rounded-full bg-white px-4 py-2.5 text-xs font-extrabold text-[#6c5ce7]"
                >
                  Parent Sign In
                </Link>
              </div>
            </motion.div>
          )}

          {toast && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-3 text-sm font-black text-white shadow-lg"
            >
              ✨ {toast}
            </motion.div>
          )}

          {policyBlockMsg && (
            <div className="clay-card rounded-[28px] border-2 border-amber-300 bg-amber-50 p-6 text-amber-950">
              <div className="flex items-center gap-3">
                <Clock className="h-8 w-8 text-amber-600" />
                <div>
                  <h2 className="text-lg font-black">Learning Pause Active</h2>
                  <p className="text-sm font-bold">{policyBlockMsg}</p>
                </div>
              </div>
              <div className="mt-4 flex gap-3">
                <Link
                  href="/parent"
                  className="rounded-full bg-amber-600 px-5 py-2 text-xs font-extrabold text-white"
                >
                  Adjust in Parent Controls
                </Link>
                <button
                  onClick={() => setPolicyBlockMsg("")}
                  className="rounded-full bg-white px-4 py-2 text-xs font-extrabold text-amber-800"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          <AnimatePresence mode="wait">
            {/* HOME TAB */}
            {activeTab === "home" && (
              <motion.div
                key="tab-home"
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="space-y-6"
              >
                {/* Interactive Hero Greeting + Mood Bar */}
                <section className="clay-card rounded-[32px] p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex-1 min-w-[200px]">
                      <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-black text-[#6c5ce7]">
                        Level {level} Adventurer ✨
                      </span>
                      <h1 className="mt-2 text-2xl font-black md:text-3xl">
                        Hi, {displayName}! 👋
                      </h1>
                      <p className="mt-1 text-sm font-bold text-slate-600 sm:text-base">
                        {mascotTaps > 0 ? selectedMood.reply : "Ready to learn something awesome today?"}
                      </p>

                      {/* Mood Selector Pills */}
                      <div className="mt-3 flex flex-wrap gap-2">
                        {MOODS.map((m) => (
                          <motion.button
                            key={m.id}
                            whileHover={{ scale: 1.06 }}
                            whileTap={{ scale: 0.94 }}
                            onClick={() => {
                              playKidSound("pop", soundEffects);
                              setSelectedMood(m);
                              setMascotTaps((c) => c + 1);
                            }}
                            className={`rounded-full px-3 py-1 text-xs font-extrabold transition ${
                              selectedMood.id === m.id
                                ? "bg-[#6c5ce7] text-white shadow"
                                : "bg-slate-100 text-slate-600 hover:bg-indigo-50"
                            }`}
                          >
                            {m.emoji} {m.label}
                          </motion.button>
                        ))}
                      </div>
                    </div>

                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.07, rotate: 4 }}
                      whileTap={{ scale: 0.9, rotate: -6 }}
                      onClick={() => {
                        playKidSound("sparkle", soundEffects);
                        setMascotTaps((c) => c + 1);
                        speakGreeting(`Hi ${displayName}! ${selectedMood.reply}`);
                      }}
                      title="Tap me to say hi!"
                      className="shrink-0 rounded-3xl focus:outline-none"
                    >
                      <img
                        src="/images/hero-kid.jpg"
                        alt="Smiling learner"
                        className="h-24 w-24 rounded-3xl object-cover shadow-md md:h-28 md:w-28"
                      />
                    </motion.button>
                  </div>
                </section>

                {/* 5 Bouncy Subject & Game Tiles */}
                <section className="clay-card grid grid-cols-5 gap-2 rounded-[30px] p-3 sm:gap-3 sm:p-5">
                  {[
                    { label: "ABCs", icon: Sparkles, bg: "bg-gradient-to-br from-rose-100 to-pink-200 text-rose-600", tab: "games" as NavTab },
                    { label: "Stories", icon: BookOpen, bg: "bg-gradient-to-br from-indigo-100 to-violet-200 text-[#6c5ce7]", tab: "learn" as NavTab },
                    { label: "Math", icon: GraduationCap, bg: "bg-gradient-to-br from-amber-100 to-orange-200 text-orange-600", tab: "learn" as NavTab },
                    { label: "Science", icon: Gamepad2, bg: "bg-gradient-to-br from-teal-100 to-emerald-200 text-teal-700", tab: "games" as NavTab },
                    { label: "Arts", icon: Palette, bg: "bg-gradient-to-br from-sky-100 to-blue-200 text-sky-700", tab: "games" as NavTab },
                  ].map((sub) => {
                    const Icon = sub.icon;
                    return (
                      <motion.button
                        key={sub.label}
                        whileHover={{ y: -5, scale: 1.06 }}
                        whileTap={{ scale: 0.92 }}
                        onClick={() => switchTab(sub.tab)}
                        className="flex flex-col items-center gap-2 rounded-2xl p-1.5"
                      >
                        <span className={`clay-icon-tile flex h-12 w-12 items-center justify-center rounded-2xl sm:h-14 sm:w-14 ${sub.bg}`}>
                          <Icon className="h-6 w-6 sm:h-7 sm:w-7" />
                        </span>
                        <span className="text-[11px] font-black text-slate-700 sm:text-xs">
                          {sub.label}
                        </span>
                      </motion.button>
                    );
                  })}
                </section>

                {/* Interactive Daily Goal Banner */}
                <motion.div
                  whileHover={{ scale: 1.01 }}
                  className="flex items-center justify-between gap-4 rounded-[30px] bg-gradient-to-r from-[#8778ff] via-[#7465f8] to-[#635bff] p-6 text-white shadow-xl"
                >
                  <div className="flex-1">
                    <h2 className="text-xl font-black">Daily Goal 🌟</h2>
                    <p className="mt-1 text-sm font-semibold text-indigo-100">
                      Keep it up! Tap the star for a cheerful chime!
                    </p>
                    <div className="mt-4 flex items-center gap-3">
                      <div className="h-3 flex-1 max-w-xs overflow-hidden rounded-full bg-white/30">
                        <div
                          className="shimmer-bar h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, Math.max(20, completedIds.size * 25))}%`,
                          }}
                        />
                      </div>
                      <span className="text-xs font-black">
                        {completedIds.size} Activities Done
                      </span>
                    </div>
                  </div>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.1, rotate: 8 }}
                    whileTap={{ scale: 0.9 }}
                    animate={starSpins > 0 ? { rotate: 360 } : { y: [0, -5, 0] }}
                    transition={
                      starSpins > 0
                        ? { duration: 0.6 }
                        : { duration: 2.8, repeat: Infinity, ease: "easeInOut" }
                    }
                    onClick={() => {
                      playKidSound("win", soundEffects);
                      setStarSpins((s) => s + 1);
                    }}
                    className="shrink-0 rounded-3xl focus:outline-none"
                  >
                    <img
                      src="/images/daily-star.jpg"
                      alt="Smiling golden star"
                      className="h-24 w-24 rounded-3xl object-cover shadow-lg"
                    />
                  </motion.button>
                </motion.div>

                {/* Recommended for You */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-black">Recommended for You ✨</h2>
                    <button
                      onClick={() => switchTab("learn")}
                      className="text-xs font-extrabold text-[#6c5ce7] hover:underline"
                    >
                      See all lessons →
                    </button>
                  </div>

                  {recommendations.length > 0 ? (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {recommendations.slice(0, 2).map((rec) => {
                        const act = allActivities.find((a) => a.id === rec.activity_id);
                        return (
                          <motion.button
                            key={rec.activity_id}
                            whileHover={{ y: -5, scale: 1.02 }}
                            whileTap={{ scale: 0.97 }}
                            onClick={() => act && handleLaunchActivity(act)}
                            className="clay-card group overflow-hidden rounded-[28px] p-3 text-left"
                          >
                            <img
                              src={rec.thumbnail_url || "/images/space-explorer.jpg"}
                              alt={rec.activity_title}
                              className="h-40 w-full rounded-2xl object-cover transition group-hover:scale-[1.03]"
                            />
                            <div className="px-2 pt-3 pb-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-extrabold uppercase text-[#6c5ce7]">
                                  {rec.subject} • {rec.duration_minutes} min
                                </span>
                                {typeof rec.similarity_score === "number" && (
                                  <span className="rounded-full bg-[#edeaff] px-2.5 py-0.5 text-[10px] font-black text-[#5b4cf5]">
                                    Match {Math.round(rec.similarity_score * 100)}%
                                  </span>
                                )}
                              </div>
                              <h3 className="text-base font-black text-[#1e1b4b]">{rec.activity_title}</h3>
                              <p className="mt-0.5 line-clamp-2 text-xs font-semibold text-slate-500">
                                {rec.reason}
                              </p>
                            </div>
                          </motion.button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <motion.div
                        whileHover={{ y: -4 }}
                        onClick={() => switchTab("games")}
                        className="clay-card relative cursor-pointer overflow-hidden rounded-[28px] p-3 ring-2 ring-emerald-300"
                      >
                        <span className="absolute right-5 top-5 rounded-full bg-emerald-500 px-3 py-1 text-[10px] font-black text-white shadow">
                          Play Now!
                        </span>
                        <img src="/images/alphabet-abc.jpg" alt="Alphabet Tracing" className="h-40 w-full rounded-2xl object-cover" />
                        <div className="px-2 pt-3">
                          <h3 className="text-base font-black">Alphabet Tracing (A–Z)</h3>
                          <p className="text-xs font-bold text-slate-500">Draw &amp; Learn A for Apple!</p>
                        </div>
                      </motion.div>
                      <motion.div
                        whileHover={{ y: -3 }}
                        onClick={() => showBanner("Dino World is coming soon! Try Alphabet Tracing or Number Hop!")}
                        className="clay-card relative cursor-pointer overflow-hidden rounded-[28px] p-3"
                      >
                        <span className="absolute right-5 top-5 z-10 rounded-full bg-amber-400 px-3 py-1 text-[10px] font-black text-indigo-950 shadow">
                          Coming Soon
                        </span>
                        <img src="/images/dino-world.jpg" alt="Dino World" className="h-40 w-full rounded-2xl object-cover opacity-85" />
                        <div className="px-2 pt-3">
                          <h3 className="text-base font-black text-slate-600">Dino World</h3>
                          <p className="text-xs font-bold text-amber-600">Coming Soon</p>
                        </div>
                      </motion.div>
                    </div>
                  )}
                </section>
              </motion.div>
            )}

            {/* LEARN TAB */}
            {activeTab === "learn" && (
              <motion.div
                key="tab-learn"
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-[30px] bg-gradient-to-r from-[#7ce7dc] to-[#56d1c6] p-6 text-[#0f3f3c] shadow-lg">
                  <div>
                    <h1 className="text-2xl font-black md:text-3xl">
                      Let&apos;s Make <br /> Learning Fun! 🎈
                    </h1>
                    <p className="mt-1.5 text-sm font-bold text-teal-950/80">
                      Complete lessons, watch safe videos &amp; pass quizzes!
                    </p>
                  </div>
                  <motion.img
                    whileHover={{ rotate: [-3, 3, -3, 0], scale: 1.06 }}
                    src="/images/math-monster.jpg"
                    alt="Friendly purple monster with 2+3=5 chalkboard"
                    className="h-32 w-48 cursor-pointer rounded-2xl object-cover shadow-md"
                    onClick={() => playKidSound("pop", soundEffects)}
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {(["All", "video", "lesson", "story", "puzzle", "game"] as const).map((chip) => (
                    <motion.button
                      key={chip}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.94 }}
                      onClick={() => {
                        playKidSound("pop", soundEffects);
                        setFilterChip(chip);
                      }}
                      className={`rounded-full px-5 py-2 text-xs font-black capitalize transition ${
                        filterChip === chip
                          ? "clay-pill bg-[#6c5ce7] text-white"
                          : "clay-card text-slate-600 hover:text-[#6c5ce7]"
                      }`}
                    >
                      {chip === "video" ? "📺 Videos" : chip}
                    </motion.button>
                  ))}
                </div>

                {/* Safe Educational Video Finder */}
                <div className="clay-card space-y-3 rounded-[26px] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-black text-[#1e1b4b]">
                        📺 Safe Educational Video Finder (Free &amp; Keyless)
                      </h2>
                      <p className="text-xs font-semibold text-slate-500">
                        Searches trusted kids&apos; educational channels with privacy-enhanced embeds.
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={ytQuery}
                        onChange={(e) => setYtQuery(e.target.value)}
                        placeholder="e.g. solar, counting, shapes"
                        className="rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-semibold focus:border-[#6c5ce7] focus:outline-none"
                      />
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={handleSearchYouTube}
                        disabled={ytLoading}
                        className="clay-pill rounded-full bg-[#6c5ce7] px-4 py-1.5 text-xs font-extrabold text-white"
                      >
                        {ytLoading ? "Finding..." : "Find Videos"}
                      </motion.button>
                    </div>
                  </div>
                  {ytResults.length > 0 && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {ytResults.map((v) => (
                        <motion.button
                          key={v.youtube_id}
                          whileHover={{ scale: 1.02 }}
                          onClick={() =>
                            setOpenActivity({
                              id: v.youtube_id,
                              topic: allTopics[0]?.id ?? "",
                              topic_title: v.channel,
                              subject_slug: "science",
                              title: v.title,
                              summary: `Educational video from ${v.channel} (${v.source})`,
                              activity_type: "video",
                              content_data: {
                                youtube_id: v.youtube_id,
                                embed_url: v.embed_url,
                                steps: [{ title: v.title, body: `Watch safely from ${v.channel}!` }],
                              },
                              thumbnail_url: v.thumbnail_url,
                              duration_minutes: 5,
                              xp_reward: 20,
                              coin_reward: 10,
                              status: "published",
                            })
                          }
                          className="flex items-center gap-3 rounded-2xl bg-[#f6f5ff] p-2.5 text-left hover:bg-indigo-50"
                        >
                          <img src={v.thumbnail_url} alt={v.title} className="h-14 w-20 rounded-xl object-cover" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-black text-[#1e1b4b]">{v.title}</p>
                            <p className="text-[11px] font-bold text-[#6c5ce7]">{v.channel}</p>
                          </div>
                        </motion.button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-3.5">
                  {filteredActivities.map((act) => {
                    const done = completedIds.has(act.id);
                    return (
                      <motion.div
                        key={act.id}
                        whileHover={{ x: 4, scale: 1.01 }}
                        className="clay-card flex items-center justify-between gap-4 rounded-[26px] p-4"
                      >
                        <div className="flex items-center gap-4">
                          <img
                            src={act.thumbnail_url || "/images/jungle-lion.jpg"}
                            alt={act.title}
                            className="h-16 w-16 shrink-0 rounded-2xl object-cover shadow-xs"
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-extrabold uppercase text-[#6c5ce7]">
                                {act.topic_title} • {act.activity_type}
                              </span>
                              {done && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-700">
                                  <CheckCircle2 className="h-3 w-3" /> Done
                                </span>
                              )}
                            </div>
                            <h3 className="text-base font-black text-[#1e1b4b]">{act.title}</h3>
                            <p className="text-xs font-semibold text-slate-500">{act.summary}</p>
                          </div>
                        </div>
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => handleLaunchActivity(act)}
                          aria-label={`Open ${act.title}`}
                          className="clay-pill flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#6c5ce7] text-white"
                        >
                          <ChevronRight className="h-5 w-5" />
                        </motion.button>
                      </motion.div>
                    );
                  })}
                </div>

                {allQuizzes.length > 0 && (
                  <section className="space-y-3 pt-2">
                    <h2 className="text-lg font-black">Checkpoints &amp; Boss Challenges 🏆</h2>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {allQuizzes.map((q) => (
                        <motion.div
                          key={q.id}
                          whileHover={{ y: -3 }}
                          className="clay-card flex items-center justify-between rounded-[24px] p-5"
                        >
                          <div>
                            <span className="text-[11px] font-extrabold uppercase text-amber-600">
                              {q.is_boss_challenge ? "🔥 Boss Challenge" : "Quiz"} • {q.question_count} Qs
                            </span>
                            <h3 className="mt-0.5 text-base font-black text-[#1e1b4b]">{q.title}</h3>
                            <p className="text-xs font-bold text-slate-500">
                              +{q.xp_reward} XP • +{q.coin_reward} Coins
                            </p>
                          </div>
                          <motion.button
                            whileHover={{ scale: 1.07 }}
                            whileTap={{ scale: 0.93 }}
                            onClick={() => handleLaunchQuiz(q.id)}
                            className="clay-pill rounded-full bg-[#6c5ce7] px-4 py-2 text-xs font-extrabold text-white"
                          >
                            Start
                          </motion.button>
                        </motion.div>
                      ))}
                    </div>
                  </section>
                )}
              </motion.div>
            )}

            {/* GAMES TAB */}
            {activeTab === "games" && (
              <motion.div
                key="tab-games"
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="space-y-6"
              >
                <div>
                  <h1 className="text-2xl font-black">🎮 Playable Mini-Games</h1>
                  <p className="text-sm font-semibold text-slate-500">
                    Draw ABCs, hop numbers, explore space, and build patterns to earn rewards!
                  </p>
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  {allActivities
                    .filter(
                      (a) =>
                        a.activity_type === "game" &&
                        (a.content_data?.game_mode === "alphabet_trace" ||
                          a.content_data?.game_mode === "number_hop")
                    )
                    .map((game) => (
                      <motion.div
                        key={game.id}
                        whileHover={{ y: -6, scale: 1.02 }}
                        className="clay-card relative flex flex-col overflow-hidden rounded-[28px] p-3 ring-2 ring-emerald-200"
                      >
                        <span className="absolute right-5 top-5 z-10 rounded-full bg-emerald-500 px-3 py-1 text-xs font-black text-white shadow">
                          Play Now!
                        </span>
                        <img
                          src={game.thumbnail_url || "/images/math-monster.jpg"}
                          alt={game.title}
                          className="h-44 w-full rounded-2xl object-cover"
                        />
                        <div className="flex flex-1 flex-col justify-between p-3">
                          <div>
                            <span className="text-xs font-extrabold uppercase text-[#6c5ce7]">
                              {game.topic_title} • +{game.xp_reward} XP
                            </span>
                            <h2 className="mt-1 text-lg font-black text-[#1e1b4b]">{game.title}</h2>
                            <p className="mt-1 text-xs font-semibold text-slate-500">{game.summary}</p>
                          </div>
                          <motion.button
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleLaunchActivity(game)}
                            className="clay-pill mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#6c5ce7] py-3 text-sm font-black text-white"
                          >
                            <Play className="h-4 w-4 fill-white" /> Play Now!
                          </motion.button>
                        </div>
                      </motion.div>
                    ))}

                  {[
                    {
                      title: "Jungle Story",
                      tag: "Stories • Interactive Adventure",
                      desc: "Explore the jungle with Leo the Lion Cub in an upcoming animated game!",
                      img: "/images/jungle-lion.jpg",
                    },
                    {
                      title: "Space Quest",
                      tag: "Science • Planet Explorer",
                      desc: "Fly across planets and solve cosmic puzzles—launching soon!",
                      img: "/images/space-explorer.jpg",
                    },
                    {
                      title: "Dino World",
                      tag: "Arts • Prehistoric Patterns",
                      desc: "Feed friendly dinosaurs with pattern challenges—coming soon!",
                      img: "/images/dino-world.jpg",
                    },
                  ].map((soon) => (
                    <motion.div
                      key={soon.title}
                      whileHover={{ y: -3 }}
                      className="clay-card relative flex flex-col overflow-hidden rounded-[28px] p-3 opacity-90"
                    >
                      <span className="absolute right-5 top-5 z-10 rounded-full bg-amber-400 px-3 py-1 text-xs font-black text-indigo-950 shadow">
                        🚀 Coming Soon
                      </span>
                      <img
                        src={soon.img}
                        alt={soon.title}
                        className="h-44 w-full rounded-2xl object-cover opacity-80"
                      />
                      <div className="flex flex-1 flex-col justify-between p-3">
                        <div>
                          <span className="text-xs font-extrabold uppercase text-amber-600">
                            {soon.tag}
                          </span>
                          <h2 className="mt-1 text-lg font-black text-slate-700">{soon.title}</h2>
                          <p className="mt-1 text-xs font-semibold text-slate-500">{soon.desc}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            playKidSound("pop", soundEffects);
                            showBanner(`"${soon.title}" is coming soon! Try ABC Tracing or Number Hop!`);
                          }}
                          className="mt-4 w-full rounded-full bg-amber-100 py-3 text-sm font-black text-amber-800 hover:bg-amber-200"
                        >
                          Coming Soon
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* REWARDS TAB */}
            {activeTab === "rewards" && (
              <motion.div
                key="tab-rewards"
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-[30px] bg-gradient-to-r from-[#cbc3ff] to-[#b2a6fb] p-6 text-[#1e1b4b] shadow-lg">
                  <div className="max-w-xs">
                    <h1 className="text-2xl font-black leading-tight">
                      Great Job, <br /> You&apos;re a Star! 🌟
                    </h1>
                    <p className="mt-2 text-sm font-bold text-indigo-950/75">
                      Level {level} • {xp} XP • {coins} Coins
                    </p>
                  </div>
                  <motion.img
                    whileHover={{ scale: 1.07, rotate: 3 }}
                    src="/images/trophy-celebration.jpg"
                    alt="Smiling learner holding trophy"
                    className="h-32 w-40 rounded-2xl object-cover shadow-md"
                  />
                </div>

                <div className="clay-card grid grid-cols-3 divide-x divide-slate-100 rounded-[26px] p-5">
                  <div className="px-2">
                    <p className="text-xs font-bold text-slate-500">Activities Done</p>
                    <p className="mt-2 flex items-center gap-2 text-2xl font-black">
                      {completedIds.size} <BookOpen className="h-5 w-5 text-[#6c5ce7]" />
                    </p>
                  </div>
                  <div className="px-4">
                    <p className="text-xs font-bold text-slate-500">Current Level</p>
                    <p className="mt-2 flex items-center gap-2 text-2xl font-black">
                      {level} <Flame className="h-5 w-5 fill-orange-400 text-orange-500" />
                    </p>
                  </div>
                  <div className="px-4">
                    <p className="text-xs font-bold text-slate-500">Badges Unlocked</p>
                    <p className="mt-2 flex items-center gap-2 text-2xl font-black">
                      {rewards?.badges.filter((b) => b.unlocked).length ?? 0}{" "}
                      <Award className="h-5 w-5 text-amber-500" />
                    </p>
                  </div>
                </div>

                {rewards?.gamification_breakdown && (
                  <div className="clay-card rounded-[24px] p-4 text-xs font-bold text-slate-600">
                    <span className="font-black text-[#1e1b4b]">Gamification Formula (T = Pv + Pq + Pg): </span>
                    Videos/Lessons (Pv): <span className="text-[#6c5ce7]">{rewards.gamification_breakdown.p_v} XP</span> •{" "}
                    Quizzes (Pq): <span className="text-emerald-600">{rewards.gamification_breakdown.p_q} XP</span> •{" "}
                    Games (Pg): <span className="text-amber-600">{rewards.gamification_breakdown.p_g} XP</span> •{" "}
                    Missions: <span className="text-pink-600">{rewards.gamification_breakdown.mission_bonus} XP</span>
                  </div>
                )}

                {rewards && (
                  <section className="space-y-3">
                    <h2 className="text-lg font-black">Badges 🏅</h2>
                    <div className="clay-card grid grid-cols-2 gap-4 rounded-[26px] p-5 text-center sm:grid-cols-4">
                      {rewards.badges.map((b) => (
                        <motion.div
                          key={b.id}
                          whileHover={{ scale: 1.08, y: -3 }}
                          className={`flex flex-col items-center gap-2 ${b.unlocked ? "" : "opacity-45"}`}
                        >
                          <span className={`clay-icon-tile flex h-16 w-16 items-center justify-center rounded-2xl text-xl font-black ${b.color_class}`}>
                            {b.icon_symbol}
                          </span>
                          <span className="text-xs font-extrabold">{b.title}</span>
                        </motion.div>
                      ))}
                    </div>
                  </section>
                )}

                <section className="space-y-3">
                  <h2 className="text-lg font-black">Missions &amp; Weekly Challenge 🎁</h2>
                  <div className="space-y-3">
                    {(rewards?.missions ?? []).map((m) => (
                      <div key={m.id} className="clay-card flex flex-wrap items-center justify-between gap-4 rounded-[26px] p-4">
                        <div className="flex items-center gap-4">
                          <motion.img
                            whileHover={{ rotate: [0, -8, 8, 0] }}
                            src="/images/weekly-monster.jpg"
                            alt="Friendly green challenge monster"
                            className="h-16 w-16 shrink-0 rounded-2xl object-cover"
                          />
                          <div>
                            <span className="text-[11px] font-extrabold uppercase text-[#6c5ce7]">
                              {m.cadence} mission • +{m.xp_reward} XP • +{m.coin_reward} Coins
                            </span>
                            <h3 className="text-base font-black">{m.title}</h3>
                            <p className="text-xs font-bold text-slate-500">
                              Progress: {m.current_count} / {m.target_count}
                            </p>
                          </div>
                        </div>
                        {m.claimed ? (
                          <span className="rounded-full bg-emerald-100 px-4 py-2 text-xs font-black text-emerald-700">
                            Claimed ✓
                          </span>
                        ) : m.completed ? (
                          <motion.button
                            whileHover={{ scale: 1.06 }}
                            whileTap={{ scale: 0.94 }}
                            onClick={() => handleClaimMission(m.id)}
                            className="clay-pill rounded-full bg-[#6c5ce7] px-5 py-2 text-xs font-extrabold text-white"
                          >
                            Claim Reward
                          </motion.button>
                        ) : (
                          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pink-50 text-pink-500">
                            <Gift className="h-6 w-6" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>

                {rewards && rewards.avatar_items.length > 0 && (
                  <section className="space-y-3">
                    <h2 className="text-lg font-black">Avatar Wardrobe 👑</h2>
                    <div className="grid gap-4 sm:grid-cols-3">
                      {rewards.avatar_items.map((item) => (
                        <motion.div
                          key={item.id}
                          whileHover={{ y: -4 }}
                          className="clay-card flex flex-col justify-between rounded-[24px] p-4"
                        >
                          <div className="flex items-center gap-3">
                            <span className={`flex h-12 w-12 items-center justify-center rounded-2xl text-2xl ${item.color_class}`}>
                              {item.icon_symbol}
                            </span>
                            <div>
                              <h3 className="text-sm font-black">{item.title}</h3>
                              <p className="text-xs font-bold text-amber-600">{item.coin_cost} Coins</p>
                            </div>
                          </div>
                          <motion.button
                            whileTap={{ scale: 0.95 }}
                            disabled={item.unlocked}
                            onClick={() => handleUnlockAvatar(item.id)}
                            className={`mt-4 rounded-full py-2 text-xs font-extrabold ${
                              item.unlocked
                                ? "bg-emerald-100 text-emerald-700"
                                : "clay-pill bg-[#6c5ce7] text-white"
                            }`}
                          >
                            {item.unlocked ? "Unlocked ✓" : `Unlock (${item.coin_cost} Coins)`}
                          </motion.button>
                        </motion.div>
                      ))}
                    </div>
                  </section>
                )}
              </motion.div>
            )}

            {/* PROFILE & ACCESSIBILITY TAB */}
            {activeTab === "profile" && (
              <motion.div
                key="tab-profile"
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="clay-card space-y-6 rounded-[28px] p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <img
                      src="/images/hero-kid.jpg"
                      alt={displayName}
                      className="h-20 w-20 rounded-3xl object-cover shadow"
                    />
                    <div>
                      <h1 className="text-2xl font-black">{displayName}</h1>
                      <p className="text-sm font-bold text-slate-500">
                        {child?.age_band === "explorer_8_12" ? "Ages 8–12 (Explorer)" : "Ages 5–7 (Early Learner)"} • Level {level} • {xp} XP
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/profiles"
                    className="clay-pill rounded-full bg-[#6c5ce7] px-5 py-2.5 text-xs font-extrabold text-white"
                  >
                    Switch Learner
                  </Link>
                </div>

                <div className="rounded-3xl bg-[#f6f5ff] p-5">
                  <h2 className="text-base font-black">Accessibility &amp; Comfort Settings</h2>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <label className="flex items-center justify-between rounded-2xl bg-white p-3 text-xs font-extrabold">
                      <span>Large Text</span>
                      <input
                        type="checkbox"
                        checked={largeText}
                        onChange={(e) => setLargeText(e.target.checked)}
                        className="h-4 w-4 accent-[#6c5ce7]"
                      />
                    </label>
                    <label className="flex items-center justify-between rounded-2xl bg-white p-3 text-xs font-extrabold">
                      <span>High Contrast</span>
                      <input
                        type="checkbox"
                        checked={highContrast}
                        onChange={(e) => setHighContrast(e.target.checked)}
                        className="h-4 w-4 accent-[#6c5ce7]"
                      />
                    </label>
                    <label className="flex items-center justify-between rounded-2xl bg-white p-3 text-xs font-extrabold">
                      <span>Audio Narration</span>
                      <input
                        type="checkbox"
                        checked={audioEnabled}
                        onChange={(e) => setAudioEnabled(e.target.checked)}
                        className="h-4 w-4 accent-[#6c5ce7]"
                      />
                    </label>
                    <label className="flex items-center justify-between rounded-2xl bg-white p-3 text-xs font-extrabold">
                      <span>Reduced Motion</span>
                      <input
                        type="checkbox"
                        checked={reducedMotion}
                        onChange={(e) => setReducedMotion(e.target.checked)}
                        className="h-4 w-4 accent-[#6c5ce7]"
                      />
                    </label>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4">
                    <div>
                      <p className="text-sm font-black text-[#1e1b4b]">
                        Buddy Voice: {activePersona.emoji} {activePersona.name}
                      </p>
                      <p className="text-xs font-semibold text-slate-500">
                        {activePersona.description}
                      </p>
                    </div>
                    <button
                      onClick={() => setShowVoicePicker(true)}
                      className="clay-pill rounded-full bg-[#6c5ce7] px-4 py-2 text-xs font-extrabold text-white"
                    >
                      Change Voice 🎙️
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Floating Milo Study Buddy Button (Desktop/Tablet) */}
      <motion.button
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.94 }}
        animate={reducedMotion ? undefined : { y: [0, -6, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        onClick={() => {
          playKidSound("sparkle", soundEffects);
          setShowMilo(true);
        }}
        className="clay-pill fixed bottom-20 right-5 z-30 hidden items-center gap-2 rounded-full bg-gradient-to-r from-[#4ecdc4] to-[#2bb3a9] px-5 py-3 text-xs font-black text-white shadow-xl md:bottom-6 md:flex"
      >
        <MessageCircle className="h-4 w-4" /> Ask Milo 🤖
      </motion.button>

      {/* Mobile 5-Tab Bottom Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-20 flex items-center justify-around border-t border-indigo-100 bg-white/95 py-2.5 backdrop-blur md:hidden">
        {[
          { id: "home", label: "Home", icon: Home },
          { id: "learn", label: "Learn", icon: GraduationCap },
          { id: "games", label: "Games", icon: Gamepad2 },
          { id: "rewards", label: "Rewards", icon: Award },
          { id: "profile", label: "Profile", icon: User },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => switchTab(item.id as NavTab)}
              className={`flex flex-col items-center gap-0.5 text-[11px] font-extrabold ${
                active ? "text-[#6c5ce7]" : "text-slate-400"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      {openActivity && (
        <ActivityPlayerModal
          activity={openActivity}
          audioEnabled={audioEnabled}
          onClose={() => setOpenActivity(null)}
          onComplete={handleCompleteActivity}
        />
      )}
      {openGame && openGame.content_data?.game_mode === "alphabet_trace" && (
        <AlphabetTraceGameModal
          activity={openGame}
          onClose={() => setOpenGame(null)}
          onComplete={handleCompleteActivity}
        />
      )}
      {openGame && openGame.content_data?.game_mode !== "alphabet_trace" && (
        <MiniGameModal
          activity={openGame}
          onClose={() => setOpenGame(null)}
          onComplete={handleCompleteActivity}
        />
      )}
      {openQuiz && (
        <QuizPlayerModal
          quiz={openQuiz}
          onClose={() => setOpenQuiz(null)}
          onCompleted={async (res) => {
            const token = getChildToken();
            if (token && child) await loadChildWorkspace(token, child);
            if (res.passed) {
              setConfettiLabel(`Quiz Passed! +${res.xp_earned} XP`);
              setConfettiKey((k) => k + 1);
            }
          }}
        />
      )}
      {showMilo && <MiloDrawer onClose={() => setShowMilo(false)} />}
      {showVoicePicker && (
        <VoicePickerModal
          onClose={() => setShowVoicePicker(false)}
          onSelectPersona={(p) => setActivePersona(p)}
        />
      )}
    </div>
  );
}
