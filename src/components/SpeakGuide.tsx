"use client";

import { ChevronDown, ClipboardCheck, Lightbulb } from "lucide-react";
import { SPEAK_EXAMPLE, SPEAK_FIELDS } from "@/lib/speak-template";

/** Collapsible "what to say" template shown at the top of the chat. */
export function SpeakGuide({ onUseExample }: { onUseExample: (text: string) => void }) {
  return (
    <details open className="group rounded-lg bg-white text-slate-800 shadow-sm">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-[13px] font-semibold">
        <ClipboardCheck className="h-4 w-4 text-emerald-600" />
        What to say in your voice note
        <ChevronDown className="ml-auto h-4 w-4 text-slate-400 transition group-open:rotate-180" />
      </summary>
      <div className="border-t border-slate-100 px-3 pt-2 pb-3">
        <p className="mb-2 text-[11px] text-slate-500">Cover these points, in any order, Hindi or English:</p>
        <ol className="space-y-1.5">
          {SPEAK_FIELDS.map((f, i) => (
            <li key={f.key} className="flex gap-2 text-[12px] leading-snug">
              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-700">
                {i + 1}
              </span>
              <span>
                <span className="font-semibold">{f.label}</span>
                <span className="text-slate-500"> · “{f.hint}”</span>
              </span>
            </li>
          ))}
        </ol>
        <div className="mt-3 rounded-md bg-emerald-50 p-2 text-[12px] leading-snug text-emerald-900">
          <div className="mb-1 flex items-center gap-1 font-semibold">
            <Lightbulb className="h-3.5 w-3.5" /> Example
          </div>
          <p className="italic">“{SPEAK_EXAMPLE}”</p>
          <button
            type="button"
            onClick={() => onUseExample(SPEAK_EXAMPLE)}
            className="mt-1.5 text-[11px] font-semibold text-emerald-700 underline underline-offset-2 hover:text-emerald-900"
          >
            Put example in the message box
          </button>
        </div>
      </div>
    </details>
  );
}

/** Compact checklist shown while recording, so the rep can follow along. */
export function SpeakChips() {
  return (
    <div className="mb-2 flex flex-wrap justify-center gap-1">
      {SPEAK_FIELDS.map((f) => (
        <span key={f.key} className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 shadow-sm">
          {f.chip}
        </span>
      ))}
    </div>
  );
}
