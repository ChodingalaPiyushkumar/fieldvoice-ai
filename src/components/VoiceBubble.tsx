"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export const fmt = (s: number) => {
  const t = Math.max(0, Math.round(s));
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

const BARS = [4, 9, 6, 12, 8, 14, 5, 10, 7, 13, 6, 9, 11, 5, 8, 12, 6, 10, 4, 7];

export function VoiceBubble({ url, duration }: { url: string; duration: number }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => () => audioRef.current?.pause(), []);

  const toggle = () => {
    if (!audioRef.current) {
      const a = new Audio(url);
      a.onended = () => setPlaying(false);
      a.onpause = () => setPlaying(false);
      a.onplay = () => setPlaying(true);
      audioRef.current = a;
    }
    const a = audioRef.current;
    if (a.paused) a.play().catch(() => setPlaying(false));
    else a.pause();
  };

  return (
    <div className="flex min-w-48 items-center gap-2">
      <button
        onClick={toggle}
        aria-label={playing ? "Pause voice note" : "Play voice note"}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white"
      >
        {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
      </button>
      <div className="flex h-6 flex-1 items-center gap-[2px]">
        {BARS.map((h, i) => (
          <span key={i} className="w-[3px] rounded-full bg-emerald-700/50" style={{ height: h + 4 }} />
        ))}
      </div>
      <span className="text-xs text-slate-500 tabular-nums">{fmt(duration)}</span>
    </div>
  );
}
