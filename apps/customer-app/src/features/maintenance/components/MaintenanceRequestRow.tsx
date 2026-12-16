import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { cn } from "@repo/ui";
import {
  maintenanceStatusBadgeClass,
  maintenanceStatusLabel,
} from "../lib/maintenance-display";
import type { MaintenanceTicket } from "../maintenance.types";

function formatSubmitted(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

function previewDescription(text: string, max = 96): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max).trim()}…`;
}

export function MaintenanceRequestRow({
  ticket,
  href,
  showLease = false,
}: {
  ticket: MaintenanceTicket;
  href: string;
  /** Show which lease the request belongs to (used in the cross-lease hub list). */
  showLease?: boolean;
}) {
  const preview = previewDescription(ticket.description);
  const needsAction = ticket.status === "AWAITING_CUSTOMER_CONFIRMATION";

  return (
    <Link
      to={href}
      className={cn(
        "group flex gap-4 rounded-2xl border bg-card p-4 shadow-sm transition-colors hover:border-primary/30 hover:bg-accent/20 sm:p-5",
        needsAction ? "border-brass/45" : "border-border",
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground">{ticket.ticketNumber}</span>
          {showLease && ticket.leaseLabel ? (
            <span className="max-w-full truncate rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              {ticket.leaseLabel}
            </span>
          ) : null}
        </div>
        <p className="mt-1 text-base font-semibold tracking-tight text-foreground">
          {ticket.title}
        </p>
        {preview ? (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {preview}
          </p>
        ) : null}
        <p className="mt-2 text-xs text-muted-foreground">
          Submitted <span className="text-foreground/80">{formatSubmitted(ticket.submittedAt)}</span>
        </p>
        {needsAction ? (
          <p className="mt-2 text-xs font-semibold text-brass-ink">
            Action needed: confirm the proposed charge
          </p>
        ) : null}
      </div>
      <div className="flex shrink-0 flex-col items-end justify-between gap-2">
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-xs font-semibold",
            maintenanceStatusBadgeClass(ticket.status),
          )}
        >
          {maintenanceStatusLabel(ticket.status)}
        </span>
        <ChevronRight
          className="size-5 text-muted-foreground transition-transform group-hover:translate-x-0.5"
          aria-hidden
        />
      </div>
    </Link>
  );
}
