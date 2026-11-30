import { connection } from "next/server";
import { groqKey } from "@/lib/server";

/** Tells the client whether real voice is configured (never exposes the key). */
export async function GET() {
  await connection();
  return Response.json({ demoAvailable: groqKey() !== null });
}
