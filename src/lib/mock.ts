import type { CrmData, Scenario } from "./types";

export const MOCK_TRANSCRIPTS: Record<Exclude<Scenario, "noise">, string> = {
  success:
    "Sharma Medicals visit done, 50 petti Dolo 650 ka PO hai, delivery kal tak, competitor 10 percent discount de raha hai.",
  missing_sku:
    "Gupta Traders mein meeting ho gayi, 20 box ka order bola hai, baaki kal confirm karenge.",
};

export const MOCK_DATA: Record<Exclude<Scenario, "noise">, CrmData> = {
  success: {
    client_name: "Sharma Medicals",
    visit_status: "Meeting Done",
    order_details: {
      intent: true,
      items: [{ sku: "Dolo 650", quantity: 50 }],
      delivery_timeline: "Tomorrow",
    },
    competitor_intelligence: "10% discount",
    buyer_sentiment: "Positive",
    rep_action_items: "Ensure delivery by tomorrow; watch competitor's 10% discount offer.",
  },
  missing_sku: {
    client_name: "Gupta Traders",
    visit_status: "Follow-up Required",
    order_details: {
      intent: true,
      items: [{ sku: null, quantity: 20 }],
      delivery_timeline: null,
    },
    competitor_intelligence: null,
    buyer_sentiment: "Hesitant",
    rep_action_items: "Confirm remaining order details tomorrow.",
  },
};

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Deep copy so callers can mutate safely. */
export function mockData(s: Exclude<Scenario, "noise">): CrmData {
  return structuredClone(MOCK_DATA[s]);
}
