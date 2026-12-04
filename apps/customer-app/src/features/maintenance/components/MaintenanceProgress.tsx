import { cn } from "@repo/ui";
import {
  maintenanceProgressIndex,
} from "../lib/maintenance-display";
import type { MaintenanceTicketStatus } from "../maintenance.types";

const STEPS = ["Submitted", "Approved", "In progress", "Resolved"] as const;

/** 4-step progress bar for a maintenance request. */
export function MaintenanceProgress({ status }: { status: MaintenanceTicketStatus }) {
  const current = maintenanceProgressIndex(status);
  const resolved = status === "RESOLVED";
  const needsAction = status === "AWAITING_CUSTOMER_CONFIRMATION";

  return (
    <section
      aria-label="Request progress"
      className="rounded-2xl border border-border bg-card px-5 py-4 shadow-sm"
    >
      <ol className="grid grid-cols-4 gap-2">
        {STEPS.map((label, i) => {
          const done = resolved || i < current;
          const active = !resolved && i === current;
          return (
            <li key={label} aria-current={active ? "step" : undefined} className="min-w-0">
              <div
                className={cn(
                  "h-1 rounded-full",
                  done || active ? "bg-primary" : "bg-border",
                )}
              />
              <p
                className={cn(
                  "mt-2 truncate text-xs font-medium",
                  active
                    ? "text-foreground"
                    : done
                      ? "text-primary"
                      : "text-muted-foreground",
                )}
              >
                {label}
              </p>
            </li>
          );
        })}
      </ol>
      {needsAction ? (
        <p className="mt-3 text-xs font-medium text-brass-ink">
          Action needed: review and confirm the proposed charge below.
        </p>
      ) : null}
    </section>
  );
}
