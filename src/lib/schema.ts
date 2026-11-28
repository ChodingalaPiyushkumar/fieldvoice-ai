import { z } from "zod";
import type { CrmData } from "./types";

const STATUSES = ["Meeting Done", "Follow-up Required", "Outlet Closed"] as const;
const SENTIMENTS = ["Positive", "Neutral", "Negative", "Hesitant"] as const;

/** Case-insensitive enum match with a fallback value. */
function lenientEnum<T extends readonly string[]>(values: T, fallback: T[number]) {
  return z.preprocess((v) => {
    if (typeof v !== "string") return fallback;
    const norm = v.trim().toLowerCase().replace(/[\s_-]+/g, " ");
    const hit = values.find((x) => x.toLowerCase().replace(/[\s_-]+/g, " ") === norm);
    return hit ?? fallback;
  }, z.enum(values));
}

/** Empty strings / "null" become null; non-strings are stringified. */
const nullableString = z.preprocess((v) => {
  if (v === undefined || v === null) return null;
  if (typeof v === "string") {
    const t = v.trim();
    return t === "" || t.toLowerCase() === "null" ? null : t;
  }
  return String(v);
}, z.string().nullable());

/** "50" -> 50, "50 petti" -> 50, anything unparseable -> null. */
const nullableNumber = z.preprocess((v) => {
  if (v === undefined || v === null || v === "") return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string") {
    const m = v.replace(/,/g, "").match(/-?\d+(\.\d+)?/);
    return m ? Number(m[0]) : null;
  }
  return null;
}, z.number().nullable());

const lenientBool = z.preprocess((v) => {
  if (typeof v === "string") return ["true", "yes", "1"].includes(v.trim().toLowerCase());
  return Boolean(v);
}, z.boolean());

const itemSchema = z.object({
  sku: nullableString,
  quantity: nullableNumber,
});

export const crmSchema = z.object({
  client_name: nullableString,
  visit_status: lenientEnum(STATUSES, "Follow-up Required"),
  order_details: z.preprocess(
    (v) => (v && typeof v === "object" ? v : {}),
    z.object({
      intent: lenientBool,
      items: z.preprocess((v) => (Array.isArray(v) ? v : []), z.array(itemSchema)),
      delivery_timeline: nullableString,
    }),
  ),
  competitor_intelligence: nullableString,
  buyer_sentiment: lenientEnum(SENTIMENTS, "Neutral"),
  rep_action_items: nullableString,
});

export function parseCrm(raw: unknown): CrmData | null {
  const r = crmSchema.safeParse(raw);
  return r.success ? (r.data as CrmData) : null;
}
