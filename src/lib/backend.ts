import type { AudioRequest, TextRequest } from "./pipeline";
import type { ProcessResponse } from "./types";

/** Where the app sends voice notes and typed messages: a Next.js server, or code running in the page. */
export interface Backend {
  processAudio(req: AudioRequest): Promise<ProcessResponse>;
  processText(req: TextRequest): Promise<ProcessResponse>;
  /** Free Demo availability. needsKey: the viewer must paste their own Groq key. */
  demoConfig(): Promise<{ available: boolean; needsKey: boolean }>;
}

function isProcessResponse(x: unknown): x is ProcessResponse {
  return !!x && typeof x === "object" && "replyType" in x;
}

async function call(url: string, init: RequestInit): Promise<ProcessResponse> {
  const r = await fetch(url, init);
  const json: unknown = await r.json().catch(() => null);
  if (!r.ok || !isProcessResponse(json)) throw new Error("bad response");
  return json;
}

export const httpBackend: Backend = {
  processAudio(req) {
    const fd = new FormData();
    fd.append("audio", req.audio, req.filename);
    fd.append("duration", String(req.duration));
    fd.append("mode", req.mode);
    fd.append("scenario", req.scenario);
    fd.append("apiKey", req.apiKey);
    fd.append("lowVolume", String(req.lowVolume));
    return call("/api/process-audio", { method: "POST", body: fd });
  },
  processText(req) {
    return call("/api/process-text", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    });
  },
  async demoConfig() {
    const c = (await fetch("/api/config").then((r) => r.json())) as { demoAvailable?: boolean };
    return { available: !!c.demoAvailable, needsKey: false };
  },
};
