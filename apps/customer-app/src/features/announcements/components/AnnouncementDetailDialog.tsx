import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  X,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle, Button } from "@repo/ui";
import { cn } from "@customer-app/lib/cn";
import {
  announcementActionCompletedAtLabel,
  completedAnnouncementActionHeadline,
  formatFullDate,
} from "@customer-app/shared/lib/customer-announcement.utils";
import { customerAnnouncementService } from "@customer-app/shared/services/customer-announcement.service";
import type { CustomerAnnouncement } from "@customer-app/shared/types/customer-announcement.types";
import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";

type Props = {
  announcement: CustomerAnnouncement | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function AnnouncementDetailDialog({
  announcement,
  open,
  onOpenChange,
}: Props) {
  if (!announcement) return null;

  const priority = announcement.priority;
  const queryClient = useQueryClient();
  const [pollSelection, setPollSelection] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  const actionConfig = useMemo(() => {
    const raw = announcement.actionConfigJson;
    if (!raw) return null;
    try {
      return JSON.parse(raw) as unknown;
    } catch {
      return null;
    }
  }, [announcement.actionConfigJson]);

  const requiresAction = announcement.requiresAction === true;
  // Treat missing status as pending (back-end may omit row until backfill); only hide after COMPLETED.
  const actionPending =
    requiresAction && String(announcement.actionStatus ?? "").toUpperCase() !== "COMPLETED";
  const effectiveActionType =
    String(announcement.actionType ?? "").trim().toUpperCase() ||
    (requiresAction ? "ACK" : "");

  const actionCompletedAtLine = announcementActionCompletedAtLabel(
    announcement.actionCompletedAt,
  );

  const pollOptions = useMemo(() => {
    if (effectiveActionType !== "POLL") return [];
    if (!actionConfig || typeof actionConfig !== "object") return [];
    const cfg = actionConfig as { options?: Array<{ id?: string; label?: string }> };
    return (cfg.options ?? [])
      .filter((o) => o && typeof o.id === "string" && typeof o.label === "string")
      .map((o) => ({ id: o.id as string, label: o.label as string }));
  }, [actionConfig, effectiveActionType]);

  const complete = async (body: { selectedOptionId?: string } = {}) => {
    if (!announcement) return;
    setSubmitting(true);
    try {
      await customerAnnouncementService.completeAction(announcement.id, body);
      await queryClient.invalidateQueries({ queryKey: customerKeys.announcements.list() });
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[min(90vh,720px)] w-[min(96vw,640px)] flex-col gap-0 overflow-hidden rounded-2xl border-border p-0 shadow-lg">
        <header className="flex shrink-0 items-center justify-between border-b border-border bg-card px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="flex items-center gap-1.5 rounded-lg px-1 py-0.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ChevronLeft className="size-4" />
            Back
          </button>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="px-4 pb-8 pt-4 sm:px-6 sm:pt-5">
            {priority !== "NORMAL" ? (
              <div
                className={cn(
                  "flex items-start gap-2.5 rounded-xl border px-3.5 py-3",
                  priority === "URGENT" &&
                    "border-destructive/25 bg-destructive/10",
                  priority === "IMPORTANT" &&
                    "border-amber-500/30 bg-amber-500/10 dark:border-amber-900/50 dark:bg-amber-950/35",
                )}
              >
                {priority === "URGENT" ? (
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
                ) : (
                  <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-300" />
                )}
                <p
                  className={cn(
                    "text-xs font-medium leading-relaxed",
                    priority === "URGENT"
                      ? "text-destructive"
                      : "text-amber-900 dark:text-amber-100",
                  )}
                >
                  {priority === "URGENT"
                    ? "This is an urgent announcement that requires your attention."
                    : "This is an important announcement. Please read carefully."}
                </p>
              </div>
            ) : null}

            <p
              className={cn(
                "text-xs text-muted-foreground",
                priority !== "NORMAL" ? "mt-4" : "mt-0",
              )}
            >
              Published {formatFullDate(announcement.publishDate)}
            </p>

            <DialogTitle className="mt-3 text-left text-xl font-semibold leading-snug tracking-tight text-foreground sm:text-2xl">
              {announcement.title}
            </DialogTitle>

            <div className="my-5 h-px w-full bg-border" />

            <div className="whitespace-pre-wrap text-[15px] leading-relaxed text-foreground/90">
              {announcement.body}
            </div>

            {actionPending ? (
              <>
                <div className="my-6 h-px w-full bg-border" />

                <section className="space-y-3">
                  <p className="text-sm font-medium text-foreground">
                    Action required
                  </p>

                  {effectiveActionType === "ACK" ? (
                    <Button
                      type="button"
                      disabled={submitting}
                      onClick={() => complete({})}
                      className="w-full"
                    >
                      I have read this
                    </Button>
                  ) : null}

                  {effectiveActionType === "POLL" ? (
                    <div className="space-y-3">
                      <div className="space-y-2">
                        {pollOptions.map((opt) => (
                          <label
                            key={opt.id}
                            className={cn(
                              "flex cursor-pointer items-start gap-2 rounded-lg border p-3 text-sm",
                              pollSelection === opt.id
                                ? "border-primary/40 bg-primary/5"
                                : "border-border bg-card",
                            )}
                          >
                            <input
                              type="radio"
                              name="announcement-poll"
                              value={opt.id}
                              checked={pollSelection === opt.id}
                              onChange={() => setPollSelection(opt.id)}
                              className="mt-1"
                            />
                            <span className="text-foreground/90">{opt.label}</span>
                          </label>
                        ))}
                      </div>

                      <Button
                        type="button"
                        disabled={submitting || !pollSelection}
                        onClick={() => complete({ selectedOptionId: pollSelection })}
                        className="w-full"
                      >
                        Submit vote
                      </Button>
                    </div>
                  ) : null}

                  {effectiveActionType === "PAYMENT" ||
                  effectiveActionType === "CTA" ? (
                    <Button
                      type="button"
                      disabled={submitting}
                      onClick={async () => {
                        const cfg = (actionConfig ?? {}) as { href?: string; label?: string };
                        await complete({});
                        if (cfg.href && typeof cfg.href === "string") {
                          window.location.assign(cfg.href);
                        }
                      }}
                      className="w-full"
                    >
                      {(() => {
                        const cfg = (actionConfig ?? {}) as { label?: string };
                        return typeof cfg.label === "string" && cfg.label.trim()
                          ? cfg.label.trim()
                          : "Continue";
                      })()}
                    </Button>
                  ) : null}
                </section>
              </>
            ) : null}

            {requiresAction && !actionPending ? (
              <>
                <div className="my-6 h-px w-full bg-border" />
                <section
                  className="flex gap-3 rounded-xl border border-emerald-200/90 bg-emerald-50/90 px-4 py-3 dark:border-emerald-900/50 dark:bg-emerald-950/35"
                  aria-live="polite"
                >
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-emerald-950 dark:text-emerald-50">
                      {completedAnnouncementActionHeadline(effectiveActionType)}
                    </p>
                    {actionCompletedAtLine ? (
                      <p className="mt-1 text-xs text-emerald-800/90 dark:text-emerald-200/80">
                        {actionCompletedAtLine}
                      </p>
                    ) : null}
                  </div>
                </section>
              </>
            ) : null}

            <div className="my-6 h-px w-full bg-border" />

            <footer className="space-y-1 text-xs text-muted-foreground">
              <p>Posted by Property Management</p>
              {announcement.expiryDate ? (
                <p>Expires {formatFullDate(announcement.expiryDate)}</p>
              ) : null}
            </footer>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
