export type VisitStatus = "Meeting Done" | "Follow-up Required" | "Outlet Closed";
export type Sentiment = "Positive" | "Neutral" | "Negative" | "Hesitant";

export interface OrderItem {
  sku: string | null;
  quantity: number | null;
}

export interface CrmData {
  client_name: string | null;
  visit_status: VisitStatus;
  order_details: {
    intent: boolean;
    items: OrderItem[];
    delivery_timeline: string | null;
  };
  competitor_intelligence: string | null;
  buyer_sentiment: Sentiment;
  rep_action_items: string | null;
}

export type Mode = "mock" | "demo" | "live";
export type Scenario = "success" | "missing_sku" | "noise";
export type ScenarioChoice = "auto" | Scenario;
export type ReplyType = "success" | "missing_sku" | "noise";

export interface ProcessResponse {
  transcript: string;
  data: CrmData | null;
  replyType: ReplyType;
}

export interface ErrorResponse {
  error: string;
}
