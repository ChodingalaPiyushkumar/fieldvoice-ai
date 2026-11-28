import { mockData, sleep } from "@/lib/mock";
import { errorResponse, parseScenario, parseTranscript, respond } from "@/lib/server";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      text?: string;
      mode?: string;
      scenario?: string;
      apiKey?: string;
    };
    const text = String(body.text ?? "").trim();
    if (!text) return errorResponse(400, "Empty message.");

    if (body.mode !== "live") {
      await sleep(1000);
      // Typed messages are never Noise: Noise falls back to Success.
      const s = parseScenario(body.scenario);
      return respond(text, mockData(s === "noise" ? "success" : s));
    }

    const apiKey = String(body.apiKey ?? "").trim();
    if (!apiKey) return errorResponse(400, "Missing OpenAI API key.");
    const data = await parseTranscript(text, apiKey);
    return respond(text, data);
  } catch (err) {
    console.error("[process-text]", err);
    return errorResponse();
  }
}
