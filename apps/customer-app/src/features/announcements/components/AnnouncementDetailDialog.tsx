import { AlertCircle, AlertTriangle, ChevronLeft, X } from "lucide-react";
import { Dialog, DialogContent } from "@repo/ui";
import { cn } from "@customer-app/lib/cn";
import {
  formatFullDate,
} from "@customer-app/shared/lib/customer-announcement.utils";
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
      <DialogContent className="max-h-[90vh] w-[min(96vw,760px)] overflow-y-auto p-0">
        <div className="mx-auto max-w-[640px] px-4 pb-8">
          <div className="sticky top-0 -mx-4 flex items-center justify-between border-b border-stone-100 bg-white/90 px-4 py-3 backdrop-blur-sm">
            <button
              onClick={() => onOpenChange(false)}
              className="flex items-center gap-1.5 text-sm text-stone-600 hover:text-stone-900"
            >
              <ChevronLeft className="size-4" />
              Back
            </button>
            <button onClick={() => onOpenChange(false)} className="rounded-md p-1 hover:bg-stone-100">
              <X className="size-4 text-stone-500" />
            </button>
          </div>

          {priority !== "NORMAL" ? (
            <div
              className={cn(
                "mt-4 flex items-start gap-2 rounded-xl border p-3",
                priority === "URGENT" && "border-red-200 bg-red-50",
                priority === "IMPORTANT" && "border-orange-200 bg-orange-50",
              )}
            >
              {priority === "URGENT" ? (
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-600" />
              ) : (
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-orange-600" />
              )}
              <p className={cn("text-xs font-medium", priority === "URGENT" ? "text-red-800" : "text-orange-800")}>
                {priority === "URGENT"
                  ? "This is an urgent announcement that requires your attention."
                  : "This is an important announcement. Please read carefully."}
              </p>
            </div>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-stone-400">
            <span>Published {formatFullDate(announcement.publishDate)}</span>
          </div>

          <h1 className="mt-2 text-2xl font-semibold leading-tight text-stone-900">{announcement.title}</h1>
          <div className="mt-6 border-t border-stone-100" />
          <div className="mt-6 whitespace-pre-wrap text-[15px] leading-relaxed text-stone-700">{announcement.body}</div>
          <div className="mt-8 border-t border-stone-100" />
          <div className="mt-6 space-y-1 text-xs text-stone-400">
            <p>Posted by Property Management</p>
            {announcement.expiryDate ? <p>Expires: {formatFullDate(announcement.expiryDate)}</p> : null}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
