import {
  AlertCircle,
  AlertTriangle,
  ChevronRight,
  Megaphone,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { cn } from "@customer-app/lib/cn";
import { AnnouncementDetailDialog } from "@customer-app/features/announcements/components/AnnouncementDetailDialog";
import {
  formatFullDate,
  relativeTimeFromDate,
} from "@customer-app/shared/lib/customer-announcement.utils";
import { useCustomerPublishedAnnouncements } from "@customer-app/shared/queries/customer-announcement.query";
import type { CustomerAnnouncement } from "@customer-app/shared/types/customer-announcement.types";

const items = [
  {
    title: "Booking confirmed",
    body: "Your booking for Meeting Room Alpha on 8 Apr has been confirmed.",
    time: "2 hours ago",
    unread: true,
    action: { label: "View booking", to: "/bookings/bk-1" },
  },
  {
    title: "Payment reminder",
    body: "Invoice INV-2026-0042 (฿ 8,500) is due on 15 Apr.",
    time: "Yesterday",
    unread: true,
    action: { label: "Pay now", to: "/billing/inv-1/pay" },
  },
  {
    title: "Maintenance update",
    body: "Your request #MR-0023 has been assigned to a technician.",
    time: "2 days ago",
    unread: false,
  },
];

export function NotificationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selected, setSelected] = useState<CustomerAnnouncement | null>(null);
  const tab =
    searchParams.get("tab") === "announcements" ? "announcements" : "activity";
  const announcementsQuery = useCustomerPublishedAnnouncements();
  const announcements = announcementsQuery.data ?? [];
  const counts = useMemo(() => {
    return {
      all: announcements.length,
      urgent: announcements.filter((a) => a.priority === "URGENT").length,
      important: announcements.filter((a) => a.priority === "IMPORTANT").length,
      general: announcements.filter((a) => a.priority === "NORMAL").length,
    };
  }, [announcements]);
  const [priorityTab, setPriorityTab] = useState<
    "ALL" | "URGENT" | "IMPORTANT" | "NORMAL"
  >("ALL");
  const filteredAnnouncements = useMemo(() => {
    const sorted = [...announcements].sort((a, b) =>
      b.publishDate.localeCompare(a.publishDate),
    );
    if (priorityTab === "ALL") return sorted;
    return sorted.filter((a) => a.priority === priorityTab);
  }, [announcements, priorityTab]);

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setSearchParams({ tab: "activity" })}
          className={cn(
            "rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all",
            tab === "activity"
              ? "bg-stone-900 text-white"
              : "bg-stone-100 text-stone-500 hover:bg-stone-200",
          )}
        >
          Activity
        </button>
        <button
          type="button"
          onClick={() => setSearchParams({ tab: "announcements" })}
          className={cn(
            "rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all",
            tab === "announcements"
              ? "bg-stone-900 text-white"
              : "bg-stone-100 text-stone-500 hover:bg-stone-200",
          )}
        >
          Announcements
        </button>
      </div>
      {tab === "activity" ? (
        <>
          <div className="flex justify-end">
            <button
              type="button"
              className="text-sm font-medium text-primary hover:underline"
            >
              Mark all as read
            </button>
          </div>
          <ul className="space-y-2">
            {items.map((n) => (
              <li
                key={n.title}
                className="rounded-2xl border border-border bg-card p-4 shadow-sm"
              >
                <div className="flex gap-2">
                  {n.unread ? (
                    <span className="mt-1 size-2 shrink-0 rounded-full bg-primary" />
                  ) : (
                    <span className="w-2" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p
                      className={
                        n.unread
                          ? "font-semibold text-foreground"
                          : "font-medium text-muted-foreground"
                      }
                    >
                      {n.title}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {n.body}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {n.time}
                    </p>
                    {n.action ? (
                      <Link
                        to={n.action.to}
                        className="mt-2 inline-block text-sm font-medium text-primary hover:underline"
                      >
                        {n.action.label} →
                      </Link>
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { key: "ALL", label: "All", count: counts.all },
              { key: "URGENT", label: "Urgent", count: counts.urgent },
              { key: "IMPORTANT", label: "Important", count: counts.important },
              { key: "NORMAL", label: "General", count: counts.general },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() =>
                  setPriorityTab(
                    t.key as "ALL" | "URGENT" | "IMPORTANT" | "NORMAL",
                  )
                }
                className={cn(
                  "rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all",
                  priorityTab === t.key
                    ? "bg-stone-900 text-white"
                    : "bg-stone-100 text-stone-500 hover:bg-stone-200",
                )}
              >
                {t.label}
                {t.count > 0 ? (
                  <span
                    className={cn(
                      "ml-1.5 text-[10px]",
                      priorityTab === t.key
                        ? "text-white/80"
                        : "text-stone-400",
                    )}
                  >
                    {t.count}
                  </span>
                ) : null}
              </button>
            ))}
          </div>

          {filteredAnnouncements.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-stone-300 py-16 text-center">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-stone-100">
                <Megaphone className="size-6 text-stone-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-stone-700">
                  No announcements
                </p>
                <p className="mt-1 text-xs text-stone-400">
                  You're all caught up. Check back later for updates.
                </p>
              </div>
            </div>
          ) : (
            <ul className="space-y-3">
              {filteredAnnouncements.map((a) => {
                return (
                  <li key={a.id}>
                    <button
                      type="button"
                      role="article"
                      aria-label={`${a.priority} announcement: ${a.title}`}
                      onClick={() => setSelected(a)}
                      className={cn(
                        "group w-full cursor-pointer overflow-hidden rounded-xl border bg-white p-5 text-left transition-all hover:border-stone-300 hover:shadow-sm",
                        a.priority === "URGENT" && "border-red-200",
                        a.priority === "IMPORTANT" && "border-orange-200",
                        a.priority === "NORMAL" && "border-stone-200",
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {a.priority === "URGENT" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
                              <AlertTriangle className="size-3" />
                              Urgent
                            </span>
                          ) : a.priority === "IMPORTANT" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-xs font-medium text-orange-700">
                              <AlertCircle className="size-3" />
                              Important
                            </span>
                          ) : (
                            <span className="text-xs font-medium text-stone-400">
                              General
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-stone-400">
                          {relativeTimeFromDate(a.publishDate)}
                        </span>
                      </div>
                      <h3
                        className="mt-3 line-clamp-1 text-base font-semibold text-stone-900"
                      >
                        {a.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-stone-500">
                        {a.body}
                      </p>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-xs text-stone-400">
                          {formatFullDate(a.publishDate)}
                        </span>
                        <span className="flex items-center gap-1 text-xs font-medium text-[#E7AE59] group-hover:underline">
                          Read more
                          <ChevronRight className="size-3" />
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <AnnouncementDetailDialog
            announcement={selected}
            open={!!selected}
            onOpenChange={(open) => {
              if (!open) setSelected(null);
            }}
          />
        </div>
      )}
    </div>
  );
}
