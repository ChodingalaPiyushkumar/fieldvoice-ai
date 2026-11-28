import { mockData, MOCK_TRANSCRIPTS, sleep } from "./mock";
import { parseTranscript, replyTypeFor, transcribe, type Provider } from "./core";
import type { CrmData, Mode, ProcessResponse, ReplyType, Scenario } from "./types";

const MIN_DURATION_S = 2;
const MIN_BYTES = 3 * 1024;
const MAX_DEMO_DURATION_S = 90; // keeps the shared free-tier quota from being burned by long clips
const MAX_DEMO_TEXT = 1000;

/** An error whose message is safe to show the caller (HTTP 400). */
export class UserError extends Error {}

export type ResolveProvider = (mode: Exclude<Mode, "mock">, apiKey: string) => Provider;

export interface AudioRequest {
  audio: Blob;
  filename: string;
  duration: number;
  mode: Mode;
  scenario: Scenario;
  apiKey: string;
  lowVolume: boolean;
}

export interface TextRequest {
  text: string;
  mode: Mode;
  scenario: Scenario;
  apiKey: string;
}

export function parseMode(v: unknown): Mode {
  return v === "live" || v === "demo" ? v : "mock";
}

export function parseScenario(v: unknown): Scenario {
  return v === "missing_sku" || v === "noise" ? v : "success";
}

const result = (transcript: string, data: CrmData | null, replyType?: ReplyType): ProcessResponse => ({
  transcript,
  data,
  replyType: replyType ?? (data ? replyTypeFor(data) : "noise"),
});

export async function runAudio(req: AudioRequest, resolve: ResolveProvider): Promise<ProcessResponse> {
  const { duration, audio, lowVolume, mode, scenario } = req;
  // Noise check (all modes)
  if (!Number.isFinite(duration) || duration < MIN_DURATION_S || audio.size < MIN_BYTES || lowVolume) {
    return result("", null, "noise");
  }

  if (mode === "mock") {
    await sleep(1500); // simulated STT
    if (scenario === "noise") return result("", null, "noise");
    const transcript = MOCK_TRANSCRIPTS[scenario];
    await sleep(1000); // simulated LLM
    return result(transcript, mockData(scenario));
  }

  if (mode === "demo" && duration > MAX_DEMO_DURATION_S) throw new UserError("Voice note too long for the free demo.");
  const provider = resolve(mode, req.apiKey.trim());
  const transcript = await transcribe(audio, req.filename, provider);
  if (!transcript) return result("", null, "noise");
  return result(transcript, await parseTranscript(transcript, provider));
}

export async function runText(req: TextRequest, resolve: ResolveProvider): Promise<ProcessResponse> {
  const text = req.text.trim();
  if (!text) throw new UserError("Empty message.");

  if (req.mode === "mock") {
    await sleep(1000);
    // Typed messages are never Noise: Noise falls back to Success.
    return result(text, mockData(req.scenario === "noise" ? "success" : req.scenario));
  }

  if (req.mode === "demo" && text.length > MAX_DEMO_TEXT) throw new UserError("Message too long.");
  const provider = resolve(req.mode, req.apiKey.trim());
  return result(text, await parseTranscript(text, provider));
}
