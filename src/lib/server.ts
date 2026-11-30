import { groqProvider, openaiProvider, type Provider } from "./core";
import { UserError, type ResolveProvider } from "./pipeline";
import type { Mode } from "./types";

/** GROQ_API_KEY from the environment; empty or the .env.example placeholder counts as not set. */
export function groqKey(): string | null {
  const key = process.env.GROQ_API_KEY?.trim();
  return key && !/^your_|placeholder/i.test(key) ? key : null;
}

/** Free demo on the server: Groq with a server-side key, so viewers need no key. */
export function serverGroq(): Provider | null {
  const key = groqKey();
  return key ? groqProvider(key, process.env.GROQ_STT_MODEL, process.env.GROQ_LLM_MODEL) : null;
}

export const resolveServerProvider: ResolveProvider = (mode: Exclude<Mode, "mock">, apiKey: string) => {
  if (mode === "demo") {
    const p = serverGroq();
    if (!p) throw new UserError("Free demo is not configured on this server.");
    return p;
  }
  if (!apiKey) throw new UserError("Missing OpenAI API key.");
  return openaiProvider(apiKey);
};

export function errorResponse(err: unknown, tag: string) {
  if (err instanceof UserError) return Response.json({ error: err.message }, { status: 400 });
  console.error(`[${tag}]`, err);
  return Response.json({ error: "Something went wrong, please try again." }, { status: 500 });
}
