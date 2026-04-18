import { AlertTriangle, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { useCustomerPublishedAnnouncements } from "@customer-app/shared/queries/customer-announcement.query";
import { relativeTimeFromDate } from "@customer-app/shared/lib/customer-announcement.utils";
import type { CustomerAnnouncement } from "@customer-app/shared/types/customer-announcement.types";

type Props = {
  onView: (announcement: CustomerAnnouncement) => void;
};

export function UrgentAnnouncementBanner({ onView }: Props) {
  const session = useAuthSession();
  const [dismissedBySession, setDismissedBySession] = useState<string | null>(
    null,
  );
  const announcementQuery = useCustomerPublishedAnnouncements();

  const urgent = useMemo(() => {
    const toStamp = (a: CustomerAnnouncement) =>
      new Date(`${a.publishDate}T${a.publishTime || "00:00"}:00`).getTime();
    return (announcementQuery.data ?? [])
      .filter((a) => a.priority === "URGENT")
      .sort((a, b) => toStamp(b) - toStamp(a))[0];
  }, [announcementQuery.data]);

  if (!urgent) return null;

  const userId = session?.user.id ?? "guest";
  const dismissKey = `${userId}:${urgent.id}`;
  if (dismissedBySession === dismissKey) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="border-b border-red-200 bg-red-50"
    >
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-2.5 sm:px-6">
        <button
          type="button"
          onClick={() => onView(urgent)}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          <AlertTriangle className="size-4 shrink-0 text-red-600" />
          <p className="truncate text-sm text-red-800">
            <span className="font-semibold">Urgent:</span> {urgent.title} (
            {relativeTimeFromDate(urgent.publishDate)})
          </p>
          <span className="shrink-0 text-xs font-medium text-red-700 hover:underline">
            View
          </span>
        </button>
        <button
          type="button"
          onClick={() => setDismissedBySession(dismissKey)}
          className="rounded p-1 text-red-400 hover:bg-red-100"
          aria-label="Dismiss urgent announcement"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}
