import { SYSTEM_PROMPT, WHISPER_PROMPT } from "./prompt";
import { parseCrm } from "./schema";
import type { CrmData, ProcessResponse, ReplyType, Scenario } from "./types";

const OPENAI = "https://api.openai.com/v1";

export function isMissingSku(d: CrmData): boolean {
  if (!d.order_details.intent) return false;
  const items = d.order_details.items;
  return items.length === 0 || items.some((i) => i.sku === null);
}

export function replyTypeFor(d: CrmData): ReplyType {
  return isMissingSku(d) ? "missing_sku" : "success";
}

export function respond(transcript: string, data: CrmData | null, replyType?: ReplyType) {
  const body: ProcessResponse = {
    transcript,
    data,
    replyType: replyType ?? (data ? replyTypeFor(data) : "noise"),
  };
  return Response.json(body);
}

export function errorResponse(status = 500, error = "Something went wrong, please try again.") {
  return Response.json({ error }, { status });
}

export function parseScenario(v: unknown): Scenario {
  return v === "missing_sku" || v === "noise" ? v : "success";
}

export async function transcribe(file: File, apiKey: string): Promise<string> {
  const fd = new FormData();
  // Whisper infers the format from the extension, so keep the original filename.
  fd.append("file", file, file.name || "audio.webm");
  fd.append("model", "whisper-1");
  fd.append("prompt", WHISPER_PROMPT);
  const res = await fetch(`${OPENAI}/audio/transcriptions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: fd,
  });
  if (!res.ok) throw new Error(`Whisper ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as { text?: string };
  return (json.text ?? "").trim();
}

async function chatOnce(transcript: string, apiKey: string): Promise<CrmData | null> {
  const res = await fetch(`${OPENAI}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: transcript },
      ],
    }),
  });
  if (!res.ok) throw new Error(`Chat ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = json.choices?.[0]?.message?.content ?? "";
  try {
    return parseCrm(JSON.parse(content));
  } catch {
    return null;
  }
}

/** Parse with gpt-4o-mini; retry once if output fails validation. */
export async function parseTranscript(transcript: string, apiKey: string): Promise<CrmData> {
  const first = await chatOnce(transcript, apiKey);
  if (first) return first;
  const second = await chatOnce(transcript, apiKey);
  if (second) return second;
  throw new Error("LLM returned invalid JSON twice");
}
