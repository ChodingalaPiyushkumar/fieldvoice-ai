"use client";

import {
  Building2,
  CalendarClock,
  ChevronDown,
  ClipboardList,
  Inbox,
  Keyboard,
  Mic,
  Package,
  ShieldAlert,
  Smile,
} from "lucide-react";
import type { CrmCard } from "@/lib/ui-types";
import type { Sentiment, VisitStatus } from "@/lib/types";

const STATUS_STYLE: Record<VisitStatus, string> = {
  "Meeting Done": "bg-emerald-100 text-emerald-800",
  "Follow-up Required": "bg-amber-100 text-amber-800",
  "Outlet Closed": "bg-slate-200 text-slate-700",
};

const SENTIMENT_STYLE: Record<Sentiment, string> = {
  Positive: "bg-emerald-100 text-emerald-800",
  Neutral: "bg-slate-100 text-slate-700",
  Negative: "bg-rose-100 text-rose-800",
  Hesitant: "bg-amber-100 text-amber-800",
};

export function CrmPanel({ cards, loading }: { cards: CrmCard[]; loading: boolean }) {
  return (
    <section className="flex w-full flex-col">
      <div className="mb-4 flex items-end justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Manager CRM view</h2>
          <p className="text-sm text-slate-500">Live feed of field visits, newest first</p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          {cards.length} {cards.length === 1 ? "entry" : "entries"}
        </span>
      </div>

      <div className="space-y-4">
        {loading && <SkeletonCard />}
        {cards.length === 0 && !loading && (
          <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-white px-6 py-16 text-center text-slate-400">
            <Inbox className="mb-3 h-10 w-10" />
            <p className="font-medium text-slate-500">No visits logged yet</p>
            <p className="text-sm">Send a voice note or type an update in the chat.</p>
          </div>
        )}
        {cards.map((c) => (
          <Card key={c.id} c={c} />
        ))}
      </div>
    </section>
  );
}

function Field({ icon: Icon, label, children }: { icon: typeof Package; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-2.5">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
      <div className="min-w-0">
        <div className="text-[11px] font-medium tracking-wide text-slate-400 uppercase">{label}</div>
        <div className="text-sm text-slate-800">{children}</div>
      </div>
    </div>
  );
}

const Empty = () => <span className="text-slate-400 italic">—</span>;

function Card({ c }: { c: CrmCard }) {
  const d = c.data;
  return (
    <article className="card-in rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-start gap-2">
        <div className="mr-auto flex items-center gap-2">
          <Building2 className="h-5 w-5 text-slate-500" />
          <h3 className="text-base font-semibold text-slate-900">{d.client_name ?? "Unknown client"}</h3>
        </div>
        {c.mock && (
          <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-semibold text-violet-700">
            Mock data
          </span>
        )}
        {c.skuFilled && (
          <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-700">
            SKU updated
          </span>
        )}
        <span className="flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
          {c.source === "voice" ? <Mic className="h-3 w-3" /> : <Keyboard className="h-3 w-3" />}
          {c.source === "voice" ? "Voice" : "Text"} · {c.time}
        </span>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <span className={`rounded-md px-2 py-1 text-xs font-semibold ${STATUS_STYLE[d.visit_status]}`}>
          {d.visit_status}
        </span>
        <span className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold ${SENTIMENT_STYLE[d.buyer_sentiment]}`}>
          <Smile className="h-3.5 w-3.5" /> {d.buyer_sentiment}
        </span>
        <span
          className={`rounded-md px-2 py-1 text-xs font-semibold ${
            d.order_details.intent ? "bg-sky-100 text-sky-800" : "bg-slate-100 text-slate-600"
          }`}
        >
          {d.order_details.intent ? "Order intent" : "No order intent"}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field icon={Package} label="Order items">
          {d.order_details.items.length ? (
            <ul className="space-y-0.5">
              {d.order_details.items.map((it, i) => (
                <li key={i}>
                  <span className="font-semibold tabular-nums">{it.quantity ?? "?"}</span> ×{" "}
                  {it.sku ?? <span className="font-medium text-amber-600">SKU missing</span>}
                </li>
              ))}
            </ul>
          ) : (
            <Empty />
          )}
        </Field>
        <Field icon={CalendarClock} label="Delivery timeline">
          {d.order_details.delivery_timeline ?? <Empty />}
        </Field>
        <Field icon={ShieldAlert} label="Competitor intelligence">
          {d.competitor_intelligence ?? <Empty />}
        </Field>
        <Field icon={ClipboardList} label="Rep action items">
          {d.rep_action_items ?? <Empty />}
        </Field>
      </div>

      {c.transcript && (
        <blockquote className="mt-4 rounded-lg border-l-4 border-emerald-400 bg-slate-50 px-3 py-2 text-sm text-slate-700 italic">
          “{c.transcript}”
        </blockquote>
      )}

      <details className="group mt-3">
        <summary className="flex cursor-pointer list-none items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-700">
          <ChevronDown className="h-3.5 w-3.5 transition group-open:rotate-180" /> Raw JSON
        </summary>
        <pre className="mt-2 max-h-72 overflow-auto rounded-lg bg-slate-900 p-3 text-xs leading-relaxed text-emerald-200">
          {JSON.stringify(d, null, 2)}
        </pre>
      </details>
    </article>
  );
}

function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" aria-label="Processing visit">
      <div className="mb-4 flex items-center gap-2">
        <div className="h-5 w-5 rounded bg-slate-200" />
        <div className="h-4 w-40 rounded bg-slate-200" />
        <div className="ml-auto text-xs font-medium text-slate-400">Processing…</div>
      </div>
      <div className="mb-4 flex gap-2">
        <div className="h-6 w-24 rounded bg-slate-200" />
        <div className="h-6 w-20 rounded bg-slate-200" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-1.5">
            <div className="h-3 w-20 rounded bg-slate-200" />
            <div className="h-4 w-32 rounded bg-slate-200" />
          </div>
        ))}
      </div>
    </div>
  );
}
