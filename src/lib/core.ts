import { SYSTEM_PROMPT, WHISPER_PROMPT } from "./prompt";
import { parseCrm } from "./schema";
import type { CrmData, ReplyType } from "./types";

export interface Provider {
  baseUrl: string;
  apiKey: string;
  sttModel: string;
  /** Tried in order; later entries are fallbacks if a model is retired or unavailable. */
  llmModels: string[];
}

export function openaiProvider(apiKey: string): Provider {
  return { baseUrl: "https://api.openai.com/v1", apiKey, sttModel: "whisper-1", llmModels: ["gpt-4o-mini"] };
}

/** Groq (OpenAI-compatible, free tier). Model overrides go first; the rest are fallbacks. */
export function groqProvider(apiKey: string, sttModel?: string, llmModel?: string): Provider {
  return {
    baseUrl: "https://api.groq.com/openai/v1",
    apiKey,
    sttModel: sttModel || "whisper-large-v3-turbo",
    llmModels: [llmModel, "openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b"].filter(
      (m): m is string => !!m,
    ),
  };
}

export function isMissingSku(d: CrmData): boolean {
  if (!d.order_details.intent) return false;
  const items = d.order_details.items;
  return items.length === 0 || items.some((i) => i.sku === null);
}

export function replyTypeFor(d: CrmData): ReplyType {
  return isMissingSku(d) ? "missing_sku" : "success";
}

export async function transcribe(audio: Blob, filename: string, p: Provider): Promise<string> {
  const fd = new FormData();
  // Whisper infers the format from the extension, so keep the original filename.
  fd.append("file", audio, filename);
  fd.append("model", p.sttModel);
  fd.append("prompt", WHISPER_PROMPT);
  const res = await fetch(`${p.baseUrl}/audio/transcriptions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${p.apiKey}` },
    body: fd,
  });
  if (!res.ok) throw new Error(`Whisper ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as { text?: string };
  return (json.text ?? "").trim();
}

async function chatOnce(transcript: string, p: Provider, model: string): Promise<CrmData | null> {
  const res = await fetch(`${p.baseUrl}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${p.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: transcript },
      ],
    }),
  });
  if (res.status === 404) throw new ModelUnavailable(model);
  if (!res.ok) throw new Error(`Chat ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = json.choices?.[0]?.message?.content ?? "";
  try {
    return parseCrm(JSON.parse(content));
  } catch {
    return null;
  }
}

class ModelUnavailable extends Error {
  constructor(model: string) {
    super(`Model unavailable: ${model}`);
  }
}

/** Parse with the provider's LLM; retry once if output fails validation. Falls back to the next model if one is retired. */
export async function parseTranscript(transcript: string, p: Provider): Promise<CrmData> {
  for (const model of p.llmModels) {
    try {
      const first = await chatOnce(transcript, p, model);
      if (first) return first;
      const second = await chatOnce(transcript, p, model);
      if (second) return second;
      throw new Error("LLM returned invalid JSON twice");
    } catch (e) {
      if (e instanceof ModelUnavailable) {
        console.warn(`[llm] ${e.message}, trying next model`);
        continue;
      }
      throw e;
    }
  }
  throw new Error("No available LLM model");
}
