import { connection } from "next/server";

/** Tells the client whether the free Groq demo is configured (never exposes the key). */
export async function GET() {
  await connection();
  return Response.json({ demoAvailable: Boolean(process.env.GROQ_API_KEY?.trim()) });
}
