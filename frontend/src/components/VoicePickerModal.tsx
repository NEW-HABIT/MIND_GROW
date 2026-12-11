"use client";

import { useEffect, useState } from "react";
import { Check, Volume2, X } from "lucide-react";
import { motion } from "framer-motion";
import {
  getSavedPersonaId,
  getSavedSystemVoiceURI,
  savePersonaId,
  saveSystemVoiceURI,
  speakKidText,
  VOICE_PERSONAS,
  VoicePersona,
} from "@/lib/voice";

interface Props {
  onClose: () => void;
  onSelectPersona: (persona: VoicePersona) => void;
}

export function VoicePickerModal({ onClose, onSelectPersona }: Props) {
  const [selectedId, setSelectedId] = useState<VoicePersona["id"]>("sunny-kid");
  const [systemVoices, setSystemVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedSystemURI, setSelectedSystemURI] = useState("");

  useEffect(() => {
    setSelectedId(getSavedPersonaId());
    setSelectedSystemURI(getSavedSystemVoiceURI());

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const load = () => {
        const list = window.speechSynthesis
          .getVoices()
          .filter((v) => v.lang.toLowerCase().startsWith("en"));
        setSystemVoices(list);
      };
      load();
      window.speechSynthesis.onvoiceschanged = load;
    }
  }, []);

  function handleChoosePersona(p: VoicePersona) {
    setSelectedId(p.id);
    savePersonaId(p.id);
    onSelectPersona(p);
    speakKidText(p.sampleLine, { personaId: p.id, systemVoiceURI: selectedSystemURI });
  }

  function handleSystemVoiceChange(uri: string) {
    setSelectedSystemURI(uri);
    saveSystemVoiceURI(uri);
    const active = VOICE_PERSONAS.find((p) => p.id === selectedId) || VOICE_PERSONAS[0];
    speakKidText(active.sampleLine, { personaId: active.id, systemVoiceURI: uri });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/50 p-4 backdrop-blur-sm">
      <div className="clay-card relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[32px] p-6 sm:p-7">
        <button
          onClick={onClose}
          aria-label="Close voice picker"
          className="absolute right-5 top-5 rounded-full bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"
        >
          <X className="h-5 w-5" />
        </button>

        <span className="text-xs font-extrabold uppercase text-[#6c5ce7]">
          Fun Voice Options 🎙️
        </span>
        <h2 className="mt-1 text-2xl font-black text-[#1e1b4b]">Choose Your Buddy Voice!</h2>
        <p className="mt-1 text-xs font-bold text-slate-500">
          Tap any voice character to hear how it sounds across ABCs, stories &amp; Milo.
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {VOICE_PERSONAS.map((p) => {
            const active = selectedId === p.id;
            return (
              <motion.button
                key={p.id}
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => handleChoosePersona(p)}
                className={`flex flex-col items-start rounded-3xl border-2 p-4 text-left transition ${
                  active
                    ? "border-[#6c5ce7] bg-[#edeaff] shadow-md"
                    : "border-slate-100 bg-white hover:border-indigo-200"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="text-3xl">{p.emoji}</span>
                  {active ? (
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#6c5ce7] text-white">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  ) : (
                    <Volume2 className="h-4 w-4 text-slate-400" />
                  )}
                </div>
                <h3 className="mt-2 text-base font-black text-[#1e1b4b]">{p.name}</h3>
                <p className="text-xs font-semibold text-slate-600">{p.description}</p>
              </motion.button>
            );
          })}
        </div>

        {/* Optional Device Voice Fine-Tuning */}
        {systemVoices.length > 0 && (
          <div className="mt-5 rounded-2xl bg-[#f6f5ff] p-4">
            <label className="block text-xs font-extrabold text-[#1e1b4b]">
              Device Voice Accent (Optional — try &ldquo;Microsoft Ana&rdquo; for a kid voice!)
            </label>
            <select
              value={selectedSystemURI}
              onChange={(e) => handleSystemVoiceChange(e.target.value)}
              className="mt-2 w-full rounded-xl border border-indigo-100 bg-white px-3 py-2 text-xs font-bold text-slate-700"
            >
              <option value="">Auto (Best Match for Buddy Character)</option>
              {systemVoices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>
        )}

        <button
          onClick={onClose}
          className="clay-pill mt-6 w-full rounded-full bg-[#6c5ce7] py-3 text-sm font-black text-white"
        >
          Save Voice &amp; Keep Playing! ✨
        </button>
      </div>
    </div>
  );
}
