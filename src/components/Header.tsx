"use client";

import { AudioLines, FlaskConical, KeyRound, MapPin, Mic, Zap } from "lucide-react";
import type { Mode, ScenarioChoice } from "@/lib/types";

interface Props {
  mode: Mode;
  setMode: (m: Mode) => void;
  apiKey: string;
  setApiKey: (k: string) => void;
  scenario: ScenarioChoice;
  setScenario: (s: ScenarioChoice) => void;
  visitsLeft: number;
  demoAvailable: boolean;
  needsKey: boolean;
  sandboxed?: boolean;
}

const MODES: { id: Mode; label: string; Icon: typeof Zap }[] = [
  { id: "mock", label: "Mock Mode", Icon: FlaskConical },
  { id: "demo", label: "Free Demo", Icon: AudioLines },
  { id: "live", label: "Live API Mode", Icon: Zap },
];

export function Header({ mode, setMode, apiKey, setApiKey, scenario, setScenario, visitsLeft, demoAvailable, needsKey, sandboxed = false }: Props) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3">
        <div className="mr-auto flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <Mic className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <h1 className="text-base font-bold text-slate-900">FieldVoice AI</h1>
            <p className="text-xs text-slate-500">WhatsApp voice notes → CRM</p>
          </div>
        </div>

        <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-sm" role="radiogroup" aria-label="Mode">
          {MODES.filter((m) => !sandboxed || m.id === "mock").map(({ id, label, Icon }) => {
            const disabled = id === "demo" && !demoAvailable;
            return (
              <button
                key={id}
                role="radio"
                aria-checked={mode === id}
                disabled={disabled}
                title={disabled ? "Set GROQ_API_KEY on the server to enable the free real-voice demo" : undefined}
                onClick={() => setMode(id)}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${
                  mode === id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <Icon className="h-4 w-4" /> {label}
              </button>
            );
          })}
        </div>

        {sandboxed && (
          <span className="rounded-md bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800">
            Demo version · voice notes are simulated
          </span>
        )}

        {mode === "mock" ? (
          <label className="flex items-center gap-2 text-sm text-slate-600">
            Mock scenario
            <select
              value={scenario}
              onChange={(e) => setScenario(e.target.value as ScenarioChoice)}
              className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
            >
              <option value="auto">Auto (rotate)</option>
              <option value="success">Success</option>
              <option value="missing_sku">Missing SKU</option>
              <option value="noise">Noise</option>
            </select>
          </label>
        ) : mode === "demo" && !needsKey ? (
          <span className="rounded-md bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700">
            Real voice · Whisper via Groq (free)
          </span>
        ) : (
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <KeyRound className="h-4 w-4" />
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={mode === "demo" ? "Free Groq API key (gsk_…)" : "OpenAI API key (sk-…)"}
              autoComplete="off"
              spellCheck={false}
              className="w-56 rounded-md border border-slate-300 px-2 py-1.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
            />
            {mode === "demo" && (
              <a
                href="https://console.groq.com/keys"
                target="_blank"
                rel="noreferrer"
                className="text-xs font-medium whitespace-nowrap text-emerald-700 underline underline-offset-2"
              >
                Get free key
              </a>
            )}
          </label>
        )}

        <div
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ${
            visitsLeft > 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
          }`}
        >
          <MapPin className="h-4 w-4" />
          Visits left today: {visitsLeft}
        </div>
      </div>
    </header>
  );
}
