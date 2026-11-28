import type { CrmData } from "./types";

export type ChatMessage =
  | { id: string; from: "rep"; kind: "text"; text: string; time: string }
  | { id: string; from: "rep"; kind: "voice"; url: string; duration: number; time: string }
  | { id: string; from: "bot"; kind: "text"; text: string; time: string; error?: boolean };

export interface CrmCard {
  id: string;
  data: CrmData;
  transcript: string;
  source: "voice" | "text";
  mock: boolean;
  time: string;
  skuFilled?: boolean;
}
