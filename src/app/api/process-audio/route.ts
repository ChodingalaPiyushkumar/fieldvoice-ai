import { MOCK_TRANSCRIPTS, mockData, sleep } from "@/lib/mock";
import { errorResponse, parseScenario, parseTranscript, respond, transcribe } from "@/lib/server";

export const maxDuration = 60;

const MIN_DURATION_S = 2;
const MIN_BYTES = 3 * 1024;

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("audio");
    const duration = Number(form.get("duration") ?? 0);
    const mode = form.get("mode") === "live" ? "live" : "mock";
    const scenario = parseScenario(form.get("scenario"));
    const apiKey = String(form.get("apiKey") ?? "").trim();
    const lowVolume = form.get("lowVolume") === "true";

    if (!(file instanceof File)) return errorResponse(400, "No audio file received.");

    // Noise check (both modes)
    if (!Number.isFinite(duration) || duration < MIN_DURATION_S || file.size < MIN_BYTES || lowVolume) {
      return respond("", null, "noise");
    }

    if (mode === "mock") {
      await sleep(1500); // simulated STT
      if (scenario === "noise") return respond("", null, "noise");
      const transcript = MOCK_TRANSCRIPTS[scenario];
      await sleep(1000); // simulated LLM
      return respond(transcript, mockData(scenario));
    }

    if (!apiKey) return errorResponse(400, "Missing OpenAI API key.");
    const transcript = await transcribe(file, apiKey);
    if (!transcript) return respond("", null, "noise");
    const data = await parseTranscript(transcript, apiKey);
    return respond(transcript, data);
  } catch (err) {
    console.error("[process-audio]", err);
    return errorResponse();
  }
}
