import type { CrmData, Mode } from "./types";

export const NOISE_REPLY =
  "🔇 *Too much background traffic to hear clearly.* Could you type or re-record just the order amount?";
export const ERROR_REPLY = "Something went wrong, please try again.";
export function needKeyReply(mode: Mode) {
  return mode === "demo"
    ? "🔑 *Free Demo needs a free Groq API key.* Get one at console.groq.com/keys, paste it in the key field at the top, then send again."
    : "🔑 *Live API Mode needs an OpenAI API key.* Please paste it in the key field at the top, then send again.";
}
export const MIC_DENIED_REPLY =
  "🎤 *Microphone access was denied.* Allow mic access in your browser settings, or just type your update.";
export const MIC_UNSUPPORTED_REPLY =
  "🎤 *Voice recording isn't supported in this browser.* Please type your update instead.";

export const clientName = (d: CrmData) => d.client_name ?? "Unknown client";

export function missingSkuReply(d: CrmData) {
  return `⚠️ *Logged ${clientName(d)}, but missing the SKU.* Which product did they order?`;
}

export function successReply(d: CrmData, visitsLeft: number) {
  const orderLines = d.order_details.intent
    ? d.order_details.items.length
      ? d.order_details.items
          .map((i) => `• Order: ${i.quantity ?? "?"}x ${i.sku ?? "Unknown SKU"}`)
          .join("\n")
      : "• Order: No order"
    : "• Order: No order";
  return `✅ *Logged for ${clientName(d)}.*\n• Status: ${d.visit_status}\n${orderLines}\n*You have ${visitsLeft} visits left today.*`;
}
