"use client";

export interface VoicePersona {
  id: "sunny-kid" | "fairy-tale" | "milo-robot" | "dino-buddy";
  name: string;
  emoji: string;
  description: string;
  pitch: number;
  rate: number;
  sampleLine: string;
  preferredKeywords: string[];
}

export const VOICE_PERSONAS: VoicePersona[] = [
  {
    id: "sunny-kid",
    name: "Sunny Kid",
    emoji: "👧",
    description: "Bright, cheerful kid-style voice",
    pitch: 1.55,
    rate: 1.0,
    sampleLine: "Hi Champ! A is for Apple! Let's learn and play together!",
    preferredKeywords: ["ana", "aria", "jenny", "samantha", "google us english", "zira", "female"],
  },
  {
    id: "fairy-tale",
    name: "Story Fairy",
    emoji: "🧚",
    description: "Warm, magical story-time voice",
    pitch: 1.32,
    rate: 0.9,
    sampleLine: "Once upon a time, Leo the Lion Cub went on a jungle adventure!",
    preferredKeywords: ["sonia", "libby", "jenny", "hazel", "google uk english female", "female"],
  },
  {
    id: "milo-robot",
    name: "Milo Robot",
    emoji: "🤖",
    description: "Playful bouncy helper robot",
    pitch: 1.42,
    rate: 1.08,
    sampleLine: "Beep boop! I am Milo! Let's solve puzzles and earn shiny stars!",
    preferredKeywords: ["guy", "christopher", "ryan", "david", "google uk english male"],
  },
  {
    id: "dino-buddy",
    name: "Dino Buddy",
    emoji: "🦖",
    description: "Goofy, friendly dinosaur voice",
    pitch: 0.82,
    rate: 0.94,
    sampleLine: "Roar! Dino Buddy loves counting numbers and finding patterns!",
    preferredKeywords: ["david", "mark", "guy", "george", "male"],
  },
];

const PERSONA_KEY = "mindgrow_voice_persona";
const SYSTEM_VOICE_KEY = "mindgrow_system_voice";

export function getSavedPersonaId(): VoicePersona["id"] {
  if (typeof window === "undefined") return "sunny-kid";
  const raw = localStorage.getItem(PERSONA_KEY) as VoicePersona["id"] | null;
  return VOICE_PERSONAS.some((p) => p.id === raw) ? raw! : "sunny-kid";
}

export function savePersonaId(id: VoicePersona["id"]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(PERSONA_KEY, id);
}

export function getSavedSystemVoiceURI(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(SYSTEM_VOICE_KEY) || "";
}

export function saveSystemVoiceURI(uri: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(SYSTEM_VOICE_KEY, uri);
}

function pickBestVoice(
  voices: SpeechSynthesisVoice[],
  persona: VoicePersona,
  overrideURI?: string
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  if (overrideURI) {
    const exact = voices.find((v) => v.voiceURI === overrideURI);
    if (exact) return exact;
  }

  const englishVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
  const pool = englishVoices.length ? englishVoices : voices;

  for (const kw of persona.preferredKeywords) {
    const found = pool.find((v) => v.name.toLowerCase().includes(kw));
    if (found) return found;
  }

  const natural = pool.find((v) => v.name.toLowerCase().includes("natural") || !v.localService);
  return natural || pool[0];
}

function playRobotBeep() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    [740, 980].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.03, ctx.currentTime + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.05 + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.05);
      osc.stop(ctx.currentTime + idx * 0.05 + 0.065);
    });
  } catch {
    // optional
  }
}

export function speakKidText(
  text: string,
  options?: { personaId?: VoicePersona["id"]; systemVoiceURI?: string; enabled?: boolean }
) {
  if (options?.enabled === false) return;
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

  const personaId = options?.personaId || getSavedPersonaId();
  const persona = VOICE_PERSONAS.find((p) => p.id === personaId) || VOICE_PERSONAS[0];
  const systemVoiceURI = options?.systemVoiceURI ?? getSavedSystemVoiceURI();

  if (persona.id === "milo-robot") {
    playRobotBeep();
  }

  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  const chosenVoice = pickBestVoice(voices, persona, systemVoiceURI);
  if (chosenVoice) {
    utter.voice = chosenVoice;
  }
  utter.pitch = persona.pitch;
  utter.rate = persona.rate;
  window.speechSynthesis.speak(utter);
}
