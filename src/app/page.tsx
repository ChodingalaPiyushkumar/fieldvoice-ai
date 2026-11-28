"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChatPanel } from "@/components/ChatPanel";
import { CrmPanel } from "@/components/CrmPanel";
import { Header } from "@/components/Header";
import { useRecorder } from "@/hooks/useRecorder";
import {
  ERROR_REPLY,
  MIC_DENIED_REPLY,
  MIC_UNSUPPORTED_REPLY,
  NEED_KEY_REPLY,
  NOISE_REPLY,
  missingSkuReply,
  successReply,
} from "@/lib/replies";
import type { Mode, ProcessResponse, Scenario, ScenarioChoice } from "@/lib/types";
import type { ChatMessage, CrmCard } from "@/lib/ui-types";

const START_VISITS = 5;
const LOW_VOLUME_RMS = 0.01;
const AUTO_ORDER: Scenario[] = ["success", "missing_sku", "noise"];

// Timestamps and ids are only ever created in event handlers (browser-side).
const now = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Math.random()));

function isProcessResponse(x: unknown): x is ProcessResponse {
  return !!x && typeof x === "object" && "replyType" in x;
}

export default function Home() {
  const [mode, setMode] = useState<Mode>("mock");
  const [apiKey, setApiKey] = useState(""); // memory only, never persisted
  const [scenario, setScenario] = useState<ScenarioChoice>("auto");
  const [visitsLeft, setVisitsLeft] = useState(START_VISITS);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [cards, setCards] = useState<CrmCard[]>([]);
  const [busy, setBusy] = useState(false);
  const [pendingSkuCardId, setPendingSkuCardId] = useState<string | null>(null);

  const visitsRef = useRef(START_VISITS);
  const autoIdx = useRef(0);

  const [demoAvailable, setDemoAvailable] = useState(false);
  const modeTouched = useRef(false);

  const recorder = useRecorder();

  // If the server has a free Groq key, open in Free Demo mode so anyone can try real voice.
  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((c: { demoAvailable?: boolean }) => {
        if (!c.demoAvailable) return;
        setDemoAvailable(true);
        if (!modeTouched.current) setMode("demo");
      })
      .catch(() => {});
  }, []);

  const chooseMode = (m: Mode) => {
    modeTouched.current = true;
    setMode(m);
  };

  const push = useCallback((m: ChatMessage) => setMessages((prev) => [...prev, m]), []);
  const bot = useCallback(
    (text: string, error = false) => push({ id: uid(), from: "bot", kind: "text", text, time: now(), error }),
    [push],
  );

  /** Shared handler for both API routes. */
  const handleResult = useCallback(
    (res: ProcessResponse, source: CrmCard["source"], mock: boolean) => {
      if (res.replyType === "noise" || !res.data) {
        bot(NOISE_REPLY);
        return;
      }
      const left = Math.max(0, visitsRef.current - 1);
      visitsRef.current = left;
      setVisitsLeft(left);
      const card: CrmCard = { id: uid(), data: res.data, transcript: res.transcript, source, mock, time: now() };
      setCards((prev) => [card, ...prev]);
      if (res.replyType === "missing_sku") {
        setPendingSkuCardId(card.id);
        bot(missingSkuReply(res.data));
      } else {
        bot(successReply(res.data, left));
      }
    },
    [bot],
  );

  const call = async (url: string, init: RequestInit): Promise<ProcessResponse> => {
    const r = await fetch(url, init);
    const json: unknown = await r.json().catch(() => null);
    if (!r.ok || !isProcessResponse(json)) throw new Error("bad response");
    return json;
  };

  // ---------- Voice ----------
  const onMicStart = async () => {
    if (busy || recorder.recording) return;
    const err = await recorder.start();
    if (err === "denied") bot(MIC_DENIED_REPLY, true);
    else if (err === "unsupported") bot(MIC_UNSUPPORTED_REPLY, true);
    else if (err) bot(ERROR_REPLY, true);
  };

  const onMicCancel = () => recorder.cancel();

  const onMicStop = async () => {
    const rec = await recorder.stop();
    if (!rec) return;
    const url = URL.createObjectURL(rec.blob);
    push({ id: uid(), from: "rep", kind: "voice", url, duration: rec.duration, time: now() });
    setPendingSkuCardId(null); // a new voice note abandons any pending SKU question

    if (mode === "live" && !apiKey.trim()) {
      bot(NEED_KEY_REPLY);
      return;
    }

    let s: Scenario = scenario === "auto" ? AUTO_ORDER[autoIdx.current % 3] : scenario;
    if (mode === "mock" && scenario === "auto") autoIdx.current += 1;
    if (mode !== "mock") s = "success";

    const fd = new FormData();
    fd.append("audio", rec.blob, `audio.${rec.ext}`);
    fd.append("duration", String(rec.duration));
    fd.append("mode", mode);
    fd.append("scenario", s);
    fd.append("apiKey", mode === "live" ? apiKey.trim() : "");
    fd.append("lowVolume", String(rec.avgRms < LOW_VOLUME_RMS));

    setBusy(true);
    try {
      const res = await call("/api/process-audio", { method: "POST", body: fd });
      handleResult(res, "voice", mode === "mock");
    } catch {
      bot(ERROR_REPLY, true);
    } finally {
      setBusy(false);
    }
  };

  // ---------- Text ----------
  const onSendText = async (text: string) => {
    push({ id: uid(), from: "rep", kind: "text", text, time: now() });

    // Answer to the "missing SKU" question: patch the same card, no API call.
    if (pendingSkuCardId) {
      const target = cards.find((c) => c.id === pendingSkuCardId);
      setPendingSkuCardId(null);
      if (target) {
        const data = structuredClone(target.data);
        const items = data.order_details.items;
        if (items.length === 0) items.push({ sku: text, quantity: null });
        else items.forEach((it) => (it.sku ??= text));
        setCards((prev) => prev.map((c) => (c.id === target.id ? { ...c, data, skuFilled: true } : c)));
        bot(successReply(data, visitsRef.current));
        return;
      }
    }

    if (mode === "live" && !apiKey.trim()) {
      bot(NEED_KEY_REPLY);
      return;
    }

    // Typed messages are never Noise; Auto resolves to Success.
    const s: Scenario = scenario === "auto" || scenario === "noise" ? "success" : scenario;

    setBusy(true);
    try {
      const res = await call("/api/process-text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, mode, scenario: s, apiKey: mode === "live" ? apiKey.trim() : "" }),
      });
      handleResult(res, "text", mode === "mock");
    } catch {
      bot(ERROR_REPLY, true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Header
        mode={mode}
        setMode={chooseMode}
        demoAvailable={demoAvailable}
        apiKey={apiKey}
        setApiKey={setApiKey}
        scenario={scenario}
        setScenario={setScenario}
        visitsLeft={visitsLeft}
      />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-4 py-6 lg:flex-row lg:items-start">
        <div className="w-full lg:sticky lg:top-24 lg:w-[420px] lg:shrink-0">
          <ChatPanel
            messages={messages}
            typing={busy}
            busy={busy}
            recording={recorder.recording}
            elapsed={recorder.elapsed}
            awaitingSku={!!pendingSkuCardId}
            onSendText={onSendText}
            onMicStart={onMicStart}
            onMicStop={onMicStop}
            onMicCancel={onMicCancel}
          />
        </div>
        <div className="min-w-0 flex-1">
          <CrmPanel cards={cards} loading={busy} />
        </div>
      </main>
    </div>
  );
}
