import type { Backend } from "./backend";
import { groqProvider, openaiProvider } from "./core";
import { runAudio, runText, UserError, type ResolveProvider } from "./pipeline";

/** Runs everything inside the page: mock data, or direct calls to Groq/OpenAI with the viewer's own key. */
const resolveLocalProvider: ResolveProvider = (mode, apiKey) => {
  if (!apiKey) throw new UserError("Missing API key.");
  return mode === "demo" ? groqProvider(apiKey) : openaiProvider(apiKey);
};

export const localBackend: Backend = {
  processAudio: (req) => runAudio(req, resolveLocalProvider),
  processText: (req) => runText(req, resolveLocalProvider),
  demoConfig: async () => ({ available: true, needsKey: true }),
};
