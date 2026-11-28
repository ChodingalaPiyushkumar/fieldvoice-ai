/** What a rep should say in a voice note: one entry per CRM field. */
export const SPEAK_FIELDS = [
  { key: "client", label: "Client / shop name", hint: "Sharma Medicals", chip: "Client" },
  { key: "status", label: "Visit outcome", hint: "visit done / follow-up chahiye / shop band tha", chip: "Outcome" },
  { key: "order", label: "Product + quantity", hint: "50 petti Dolo 650", chip: "Product + Qty" },
  { key: "delivery", label: "Delivery timeline", hint: "delivery kal tak", chip: "Delivery" },
  { key: "competitor", label: "Competitor info", hint: "competitor 10% discount de raha hai", chip: "Competitor" },
  { key: "mood", label: "Buyer mood", hint: "customer khush hai / soch raha hai", chip: "Mood" },
  { key: "next", label: "Next action", hint: "parso udhaar collect karna hai", chip: "Next step" },
] as const;

export const SPEAK_EXAMPLE =
  "Sharma Medicals visit done. 50 petti Dolo 650 ka order hai, delivery kal tak. Competitor 10 percent discount de raha hai. Customer khush hai. Parso udhaar collect karna hai.";
