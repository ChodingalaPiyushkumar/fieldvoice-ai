import { parseMode, parseScenario, runText } from "@/lib/pipeline";
import { errorResponse, resolveServerProvider } from "@/lib/server";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { text?: unknown; mode?: unknown; scenario?: unknown; apiKey?: unknown };
    const res = await runText(
      {
        text: String(body.text ?? ""),
        mode: parseMode(body.mode),
        scenario: parseScenario(body.scenario),
        apiKey: String(body.apiKey ?? ""),
      },
      resolveServerProvider,
    );
    return Response.json(res);
  } catch (err) {
    return errorResponse(err, "process-text");
  }
}
