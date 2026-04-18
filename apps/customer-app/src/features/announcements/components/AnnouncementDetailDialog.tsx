import { AlertCircle, AlertTriangle, ChevronLeft, X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@repo/ui";
import { cn } from "@customer-app/lib/cn";
import { formatFullDate } from "@customer-app/shared/lib/customer-announcement.utils";
import type { CustomerAnnouncement } from "@customer-app/shared/types/customer-announcement.types";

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
                    "border-amber-200/90 bg-amber-50/90",
                )}
              >
                {priority === "URGENT" ? (
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
                ) : (
                  <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-700" />
                )}
                <p
                  className={cn(
                    "text-xs font-medium leading-relaxed",
                    priority === "URGENT"
                      ? "text-destructive"
                      : "text-amber-950",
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
