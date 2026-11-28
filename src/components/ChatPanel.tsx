"use client";

import { ArrowLeft, CheckCheck, Mic, MoreVertical, Phone, SendHorizontal, Square, Video, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ChatMessage } from "@/lib/ui-types";
import { RichText } from "./RichText";
import { SpeakChips, SpeakGuide } from "./SpeakGuide";
import { VoiceBubble, fmt } from "./VoiceBubble";

interface Props {
  messages: ChatMessage[];
  typing: boolean;
  busy: boolean;
  recording: boolean;
  elapsed: number;
  awaitingSku: boolean;
  onSendText: (t: string) => void;
  onMicStart: () => void;
  onMicStop: () => void;
  onMicCancel: () => void;
  /** Mic is simulated (no real audio is captured). */
  simulatedMic?: boolean;
}

export function ChatPanel(p: Props) {
  const [text, setText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [p.messages, p.typing]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t || p.busy) return;
    p.onSendText(t);
    setText("");
  };

  return (
    <div className="mx-auto w-full max-w-[400px]">
      <div className="mb-4">
        <h2 className="text-lg font-bold text-slate-900">Field Agent View</h2>
        <p className="text-sm text-slate-500">What the sales rep sees on WhatsApp</p>
      </div>
      <div className="overflow-hidden rounded-[2.5rem] border-[10px] border-slate-900 bg-slate-900 shadow-2xl">
        {/* Status bar */}
        <div className="flex items-center justify-between bg-[#075E54] px-6 pt-2 pb-1 text-[11px] font-medium text-white/90">
          <span>9:41</span>
          <span className="h-4 w-20 rounded-full bg-slate-900" />
          <span>5G ▮▮▮</span>
        </div>
        {/* WhatsApp header */}
        <div className="flex items-center gap-3 bg-[#075E54] px-3 py-2 text-white">
          <ArrowLeft className="h-5 w-5" />
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-200 text-sm font-bold text-emerald-900">
            FV
          </div>
          <div className="flex-1 leading-tight">
            <div className="text-sm font-semibold">FieldVoice Bot</div>
            <div className="text-[11px] text-white/75">{p.typing ? "typing…" : "online"}</div>
          </div>
          <Video className="h-5 w-5" />
          <Phone className="h-5 w-5" />
          <MoreVertical className="h-5 w-5" />
        </div>

        {/* Messages */}
        <div
          ref={scrollRef}
          className="wa-bg h-[min(60vh,520px)] space-y-2 overflow-y-auto px-3 py-3"
          aria-live="polite"
        >
          <SpeakGuide onUseExample={setText} />
          {p.messages.map((m) => (
            <Bubble key={m.id} m={m} />
          ))}
          {p.typing && (
            <div className="flex">
              <div className="rounded-lg rounded-tl-none bg-white px-3 py-2 shadow-sm">
                <span className="typing-dots" aria-label="Bot is typing">
                  <span />
                  <span />
                  <span />
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Input bar */}
        <div className="bg-[#F0F0F0] px-2 py-2">
          {p.recording && <SpeakChips />}
          {p.recording ? (
            <div className="flex items-center gap-2">
              <button
                onClick={p.onMicCancel}
                aria-label="Cancel recording"
                className="flex h-11 w-11 items-center justify-center rounded-full text-slate-500 hover:bg-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
              <div className="flex flex-1 items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm">
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" />
                <span className="font-medium text-slate-700 tabular-nums">{fmt(p.elapsed)}</span>
                <span className="text-slate-400">{p.simulatedMic ? "Simulated recording…" : "Recording…"}</span>
              </div>
              <button
                onClick={p.onMicStop}
                aria-label="Stop and send"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-[#00A884] text-white"
              >
                <Square className="h-4 w-4 fill-current" />
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="flex items-center gap-2">
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={p.awaitingSku ? "Type the product name…" : "Type a message"}
                disabled={p.busy}
                className="flex-1 rounded-full bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:opacity-60"
              />
              {text.trim() ? (
                <button
                  type="submit"
                  disabled={p.busy}
                  aria-label="Send message"
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-[#00A884] text-white disabled:opacity-60"
                >
                  <SendHorizontal className="h-5 w-5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={p.onMicStart}
                  disabled={p.busy}
                  aria-label="Record voice note"
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-[#00A884] text-white disabled:opacity-60"
                >
                  <Mic className="h-5 w-5" />
                </button>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function Bubble({ m }: { m: ChatMessage }) {
  if (m.from === "rep") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-lg rounded-tr-none bg-[#D9FDD3] px-2.5 py-1.5 text-sm text-slate-900 shadow-sm">
          {m.kind === "voice" ? <VoiceBubble url={m.url} duration={m.duration} /> : <RichText text={m.text} />}
          <div className="mt-0.5 flex items-center justify-end gap-1 text-[10px] text-slate-500">
            {m.time} <CheckCheck className="h-3.5 w-3.5 text-sky-500" />
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="flex">
      <div
        className={`max-w-[85%] rounded-lg rounded-tl-none px-2.5 py-1.5 text-sm shadow-sm ${
          m.error ? "border border-red-200 bg-red-50 text-red-700" : "bg-white text-slate-900"
        }`}
      >
        <RichText text={m.text} />
        <div className="mt-0.5 text-right text-[10px] text-slate-500">{m.time}</div>
      </div>
    </div>
  );
}
