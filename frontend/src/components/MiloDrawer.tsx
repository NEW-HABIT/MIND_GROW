"use client";

import { FormEvent, useState } from "react";
import { Send, ShieldAlert, Sparkles, Volume2, X } from "lucide-react";
import { apiFetch, getChildToken, getParentToken } from "@/lib/api";
import { speakKidText } from "@/lib/voice";

interface Props {
  onClose: () => void;
}

export function MiloDrawer({ onClose }: Props) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Array<{ role: "milo" | "kid"; text: string; source?: string | null }>>([
    {
      role: "milo",
      text: "Hi! I'm Milo, your AI study helper (not a human teacher). Ask me for a hint on Counting, Addition, Shapes, Space, or The Jungle Adventure!",
    },
  ]);
  const [loading, setLoading] = useState(false);

  async function handleAsk(e: FormEvent) {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) return;
    setMessages((prev) => [...prev, { role: "kid", text: trimmed }]);
    setQuestion("");
    setLoading(true);

    try {
      const token = getChildToken() || getParentToken();
      const res = await apiFetch<{ reply: string; source_title?: string | null }>("/milo/ask/", {
        method: "POST",
        token,
        body: JSON.stringify({ question: trimmed }),
      });
      setMessages((prev) => [...prev, { role: "milo", text: res.reply, source: res.source_title }]);
      speakKidText(res.reply, { enabled: true });
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "milo", text: "Sign in to chat with Milo safely inside MindGrow lessons!" },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-end bg-indigo-950/35 p-4 backdrop-blur-xs sm:items-center">
      <div className="clay-card flex h-[540px] w-full max-w-md flex-col overflow-hidden rounded-[30px]">
        <div className="flex items-center justify-between bg-gradient-to-r from-[#7c6cf9] to-[#5b4cf5] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-amber-300" />
            <div>
              <h2 className="text-base font-black">Milo Study Helper</h2>
              <p className="text-[11px] font-semibold text-indigo-100">
                AI Hint Assistant • Safe Approved Topics Only
              </p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Safe exit Milo" className="rounded-full bg-white/15 p-1.5 hover:bg-white/25">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto bg-[#f6f5ff] p-4">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm font-semibold ${
                m.role === "kid"
                  ? "ml-auto bg-[#6c5ce7] text-white"
                  : "bg-white text-slate-700 shadow-xs"
              }`}
            >
              <p>{m.text}</p>
              {m.role === "milo" && (
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  {m.source ? (
                    <span className="text-[10px] font-extrabold text-[#6c5ce7]">
                      Source: {m.source}
                    </span>
                  ) : (
                    <span />
                  )}
                  <button
                    onClick={() => speakKidText(m.text, { enabled: true })}
                    className="inline-flex items-center gap-1 rounded-full bg-[#f6f5ff] px-2.5 py-0.5 text-[10px] font-extrabold text-[#6c5ce7] hover:bg-indigo-100"
                  >
                    <Volume2 className="h-3 w-3" /> Read Aloud
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="border-t border-indigo-100 bg-white p-3">
          <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-slate-400">
            <span className="inline-flex items-center gap-1">
              <ShieldAlert className="h-3.5 w-3.5" /> Never share personal details
            </span>
            <button onClick={onClose} className="font-extrabold text-rose-500 hover:underline">
              Safe Exit
            </button>
          </div>
          <form onSubmit={handleAsk} className="flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask Milo for a clue..."
              className="flex-1 rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold focus:border-[#6c5ce7] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              aria-label="Send question to Milo"
              className="clay-pill flex h-10 w-10 items-center justify-center rounded-full bg-[#6c5ce7] text-white disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
