"use client";

import { MapPin, Mic } from "lucide-react";
import type { Mode, ScenarioChoice } from "@/lib/types";

/** Sample field agent shown in the header (no login in this prototype). */
const AGENT = { name: "Rahul Mehta", initials: "RM", role: "Field Agent · Ahmedabad" };

interface Props {
  /** Picked automatically by the app (no switch in the UI). */
  mode: Mode;
  scenario: ScenarioChoice;
  setScenario: (s: ScenarioChoice) => void;
  visitsLeft: number;
  sandboxed?: boolean;
  /** Server has no GROQ_API_KEY: real voice is off, the app runs on sample data. */
  keyNotSet?: boolean;
}

export function Header({ mode, scenario, setScenario, visitsLeft, sandboxed = false, keyNotSet = false }: Props) {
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

        {sandboxed && (
          <span className="rounded-md bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800">
            Demo version · voice notes are simulated
          </span>
        )}

        {keyNotSet && (
          <span
            className="rounded-md bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800"
            title="Add GROQ_API_KEY (free at console.groq.com/keys) to .env to turn on real voice"
          >
            Real voice: key not set · using sample data
          </span>
        )}

        {mode === "mock" && (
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
        )}

        <div className="flex items-center gap-2" title="Field agent (sample)">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-800">
            {AGENT.initials}
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold text-slate-900">{AGENT.name}</div>
            <div className="text-[11px] text-slate-500">{AGENT.role}</div>
          </div>
        </div>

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
