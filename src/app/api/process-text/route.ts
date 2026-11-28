import { mockData, sleep } from "@/lib/mock";
import { errorResponse, parseScenario, parseTranscript, resolveProvider, respond } from "@/lib/server";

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

    if (body.mode !== "live" && body.mode !== "demo") {
      await sleep(1000);
      // Typed messages are never Noise: Noise falls back to Success.
      const s = parseScenario(body.scenario);
      return respond(text, mockData(s === "noise" ? "success" : s));
    }

    if (body.mode === "demo" && text.length > 1000) return errorResponse(400, "Message too long.");
    const provider = resolveProvider(body.mode, String(body.apiKey ?? "").trim());
    if ("error" in provider) return errorResponse(400, provider.error);
    const data = await parseTranscript(text, provider);
    return respond(text, data);
  } catch (err) {
    console.error("[process-text]", err);
    return errorResponse();
  }
}
