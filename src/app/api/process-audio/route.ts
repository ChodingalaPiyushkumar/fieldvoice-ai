import { parseMode, parseScenario, runAudio, UserError } from "@/lib/pipeline";
import { errorResponse, resolveServerProvider } from "@/lib/server";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("audio");
    if (!(file instanceof File)) throw new UserError("No audio file received.");
    const res = await runAudio(
      {
        audio: file,
        filename: file.name || "audio.webm",
        duration: Number(form.get("duration") ?? 0),
        mode: parseMode(form.get("mode")),
        scenario: parseScenario(form.get("scenario")),
        apiKey: String(form.get("apiKey") ?? ""),
        lowVolume: form.get("lowVolume") === "true",
      },
      resolveServerProvider,
    );
    return Response.json(res);
  } catch (err) {
    return errorResponse(err, "process-audio");
  }
}
