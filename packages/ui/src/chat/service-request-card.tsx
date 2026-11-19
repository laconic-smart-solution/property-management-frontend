import { useState } from "react";
import { Button } from "../components/ui/button";
import { cn } from "../lib/utils";
import type { ChatMessage } from "./chat.types";

/** Card payload the backend posts into the support chat (see ServiceRequestServiceImpl.postCard). */
export type ServiceRequestCardOffer = {
  id: number;
  amount: number | string;
  note?: string | null;
  expiresAt: string;
};

export type ServiceRequestCardPayload = {
  type: "SERVICE_REQUEST";
  event: string;
  requestId: number;
  status: string;
  currentOfferId?: number | null;
  sourceType: string;
  sourceId: number;
  description?: string | null;
  offer?: ServiceRequestCardOffer;
  note?: string;
};

/** Current state of a request, fetched from the API. Cards show actions only from this, not from the snapshot. */
export type ServiceRequestCurrentState = {
  status: string;
  currentOfferId?: number | null;
  paid?: boolean;
};

export function parseServiceRequestCard(message: Pick<ChatMessage, "message">): ServiceRequestCardPayload | null {
  const raw = message.message?.trim();
  if (!raw || !raw.startsWith("{")) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<ServiceRequestCardPayload>;
    return parsed.type === "SERVICE_REQUEST" && typeof parsed.requestId === "number"
      ? (parsed as ServiceRequestCardPayload)
      : null;
  } catch {
    return null;
  }
}

const STATUS_LABEL: Record<string, string> = {
  REQUESTED: "Awaiting offer",
  OFFERED: "Offer sent",
  AWAITING_PAYMENT: "Awaiting payment",
  IN_PROGRESS: "In progress",
  DONE: "Done",
  CANCELLED: "Cancelled",
  DECLINED: "Declined",
};

const SOURCE_TYPE_LABEL: Record<string, string> = {
  CUSTOMER_BOOKING: "Booking",
  RENTAL_CONTRACT: "Rental",
};

function sourceLabel(card: ServiceRequestCardPayload): string | null {
  const prefix = SOURCE_TYPE_LABEL[card.sourceType];
  if (!prefix) return null;
  return `${prefix} #${card.sourceId}`;
}

const EVENT_LABEL: Record<string, string> = {
  REQUESTED: "New service request",
  OFFERED: "Offer sent",
  ACCEPTED: "Offer accepted",
  CANCELLED: "Request cancelled",
  DECLINED: "Request declined",
  EXPIRED: "Offer expired",
  IN_PROGRESS: "Work started",
  DONE: "Work completed",
};

function formatAmount(amount: number | string): string {
  const n = Number(amount);
  if (!Number.isFinite(n)) return String(amount);
  return `฿${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

function formatExpiry(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export type ServiceRequestCardProps = {
  card: ServiceRequestCardPayload;
  /** Latest state of this request from the API. */
  current?: ServiceRequestCurrentState;
  viewer: "CUSTOMER" | "ADMIN";
  busy?: boolean;
  onAccept?: (requestId: number) => void;
  onCancel?: (requestId: number) => void;
  onOffer?: (requestId: number, amount: number, note: string) => void;
  onDecline?: (requestId: number) => void;
  onStart?: (requestId: number) => void;
  onDone?: (requestId: number) => void;
};

export function ServiceRequestCard({
  card,
  current,
  viewer,
  busy,
  onAccept,
  onCancel,
  onOffer,
  onDecline,
  onStart,
  onDone,
}: ServiceRequestCardProps) {
  const [offerOpen, setOfferOpen] = useState(false);
  const [amountInput, setAmountInput] = useState("");
  const [noteInput, setNoteInput] = useState("");
  const [amountError, setAmountError] = useState<string | null>(null);

  const status = current?.status ?? card.status;
  const statusLabel = STATUS_LABEL[status] ?? status;
  const isLatestOffer =
    current?.currentOfferId != null && card.offer?.id === current.currentOfferId;
  const open = status === "REQUESTED" || status === "OFFERED";

  const submitOffer = () => {
    const amount = Number(amountInput);
    if (!Number.isFinite(amount) || amount <= 0) {
      setAmountError("Enter a price greater than zero.");
      return;
    }
    setAmountError(null);
    onOffer?.(card.requestId, amount, noteInput.trim());
    setOfferOpen(false);
    setAmountInput("");
    setNoteInput("");
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card text-sm shadow-sm">
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Service request #{card.requestId}
            {sourceLabel(card) ? ` · ${sourceLabel(card)}` : ""}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {EVENT_LABEL[card.event] ?? card.event}
          </p>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset",
            status === "DONE"
              ? "bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200"
              : status === "CANCELLED" || status === "DECLINED"
                ? "bg-muted text-muted-foreground ring-border"
                : "bg-primary/10 text-primary ring-primary/20",
          )}
        >
          {statusLabel}
        </span>
      </div>

      <div className="space-y-3 px-4 py-3">
        {card.description ? (
          <p className="whitespace-pre-wrap text-foreground">{card.description}</p>
        ) : null}

        {card.offer ? (
          <div className="rounded-xl bg-muted/50 px-3 py-2.5">
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Offer
            </p>
            <p className="mt-0.5 text-lg font-bold tabular-nums text-foreground">
              {formatAmount(card.offer.amount)}
            </p>
            {card.offer.note ? (
              <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">{card.offer.note}</p>
            ) : null}
            {status === "OFFERED" && isLatestOffer ? (
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                Valid until {formatExpiry(card.offer.expiresAt)}
              </p>
            ) : null}
          </div>
        ) : null}

        {status === "AWAITING_PAYMENT" && current?.paid !== true && viewer === "CUSTOMER" ? (
          <p className="text-xs text-muted-foreground">
            Pay the invoice in Invoices to start the work.
          </p>
        ) : null}

        {viewer === "CUSTOMER" ? (
          <div className="flex flex-wrap gap-2">
            {status === "OFFERED" && isLatestOffer ? (
              <Button type="button" size="sm" disabled={busy} onClick={() => onAccept?.(card.requestId)}>
                Accept offer
              </Button>
            ) : null}
            {open ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => onCancel?.(card.requestId)}
              >
                Cancel request
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="space-y-2">
            {open && !offerOpen ? (
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" disabled={busy} onClick={() => setOfferOpen(true)}>
                  {status === "OFFERED" ? "Send new offer" : "Send offer"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => onDecline?.(card.requestId)}
                >
                  Decline
                </Button>
              </div>
            ) : null}

            {open && offerOpen ? (
              <div className="space-y-2 rounded-xl border border-border p-3">
                <label className="block text-xs font-medium text-muted-foreground">
                  Price (THB)
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
                  />
                </label>
                {amountError ? <p className="text-xs text-destructive">{amountError}</p> : null}
                <label className="block text-xs font-medium text-muted-foreground">
                  Note for the customer (optional)
                  <textarea
                    rows={2}
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
                  />
                </label>
                <div className="flex gap-2">
                  <Button type="button" size="sm" disabled={busy} onClick={submitOffer}>
                    Send offer
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setOfferOpen(false)}>
                    Close
                  </Button>
                </div>
              </div>
            ) : null}

            {status === "AWAITING_PAYMENT" && current?.paid === true ? (
              <Button type="button" size="sm" disabled={busy} onClick={() => onStart?.(card.requestId)}>
                Start work
              </Button>
            ) : null}
            {status === "IN_PROGRESS" ? (
              <Button type="button" size="sm" disabled={busy} onClick={() => onDone?.(card.requestId)}>
                Mark done
              </Button>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
