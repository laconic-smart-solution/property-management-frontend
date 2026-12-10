import { appHref } from "@customer-app/shared/lib/app-href";
import {
  AlertCircle,
  AlertTriangle,
  ChevronRight,
  Megaphone,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { NotificationCategoryIcon } from "@customer-app/features/notifications/components/NotificationCategoryIcon";
import {
  notificationCategory,
  notificationCategoryLabel,
} from "@customer-app/features/notifications/lib/notification-category";
import { cn } from "@customer-app/lib/cn";
import { AnnouncementDetailDialog } from "@customer-app/features/announcements/components/AnnouncementDetailDialog";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import {
  completedAnnouncementActionHeadline,
  formatFullDate,
  isAnnouncementActionCompleted,
  relativeTimeFromDate,
} from "@customer-app/shared/lib/customer-announcement.utils";
import { resolveAuthServerUserId } from "@customer-app/shared/lib/customer-auth-server-user-id";
import {
  isUnreadNotification,
  relativeTimeFromDateTime,
  toNotificationTargetPath,
} from "@customer-app/shared/lib/customer-notification.utils";
import { useCustomerActiveAnnouncements } from "@customer-app/shared/queries/customer-announcement.query";
import { useCustomerNotificationStore } from "@customer-app/shared/providers/customer-notification.store";
import { customerNotificationService } from "@customer-app/shared/services/customer-notification.service";

import type { CustomerAnnouncement } from "@customer-app/shared/types/customer-announcement.types";

export function NotificationsPage() {
  const session = useAuthSession();
  const authServerUserId = resolveAuthServerUserId(session);
  const [searchParams, setSearchParams] = useSearchParams();
  const [selected, setSelected] = useState<CustomerAnnouncement | null>(null);
  const [onlyUnread, setOnlyUnread] = useState(false);
  const tab =
    searchParams.get("tab") === "announcements" ? "announcements" : "activity";
  const activityRows = useCustomerNotificationStore((s) => s.notifications);
  const unreadCount = useCustomerNotificationStore((s) => s.unreadCount);
  const isHydrating = useCustomerNotificationStore((s) => s.isHydrating);
  const syncError = useCustomerNotificationStore((s) => s.error);
  const markOneRead = useCustomerNotificationStore((s) => s.markOneRead);
  const markAllRead = useCustomerNotificationStore((s) => s.markAllRead);
  const replaceFromApi = useCustomerNotificationStore((s) => s.replaceFromApi);
  const setError = useCustomerNotificationStore((s) => s.setError);
  const openAnnouncementParam = searchParams.get("openAnnouncement");
  const announcementsQuery = useCustomerActiveAnnouncements({
    enabled: tab === "announcements" || openAnnouncementParam != null,
  });
  const announcements: CustomerAnnouncement[] = announcementsQuery.data ?? [];
  const [isActivityTabSyncing, setIsActivityTabSyncing] = useState(false);

  useEffect(() => {
    if (tab !== "activity" || !authServerUserId) return;
    let cancelled = false;
    setIsActivityTabSyncing(true);
    void customerNotificationService
      .listRecent(authServerUserId, 200)
      .then((rows) => {
        if (!cancelled) replaceFromApi(rows);
      })
      .catch(() => {
        if (!cancelled) setError("Could not sync notifications.");
      })
      .finally(() => {
        if (!cancelled) setIsActivityTabSyncing(false);
      });
    return () => {
      cancelled = true;
      setIsActivityTabSyncing(false);
    };
  }, [tab, authServerUserId, replaceFromApi, setError]);

  const visibleRows = onlyUnread ? activityRows.filter(isUnreadNotification) : activityRows;
  const showActivityLoading = isHydrating || isActivityTabSyncing;
  const showAnnouncementsLoading =
    tab === "announcements" &&
    !announcementsQuery.data &&
    (announcementsQuery.isPending || announcementsQuery.isFetching);
  const counts = useMemo(() => {
    return {
      all: announcements.length,
      urgent: announcements.filter((a: CustomerAnnouncement) => a.priority === "URGENT").length,
      important: announcements.filter((a: CustomerAnnouncement) => a.priority === "IMPORTANT").length,
      general: announcements.filter((a: CustomerAnnouncement) => a.priority === "NORMAL").length,
    };
  }, [announcements]);
  const [priorityTab, setPriorityTab] = useState<
    "ALL" | "URGENT" | "IMPORTANT" | "NORMAL"
  >("ALL");
  const filteredAnnouncements = useMemo(() => {
    const sorted = [...announcements].sort((a: CustomerAnnouncement, b: CustomerAnnouncement) =>
      b.publishDate.localeCompare(a.publishDate),
    );
    if (priorityTab === "ALL") return sorted;
    return sorted.filter((a: CustomerAnnouncement) => a.priority === priorityTab);
  }, [announcements, priorityTab]);

  useEffect(() => {
    if (tab !== "announcements" || openAnnouncementParam == null) return;
    const idNum = Number.parseInt(openAnnouncementParam, 10);
    if (!Number.isFinite(idNum)) {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.delete("openAnnouncement");
        return next;
      }, { replace: true });
      return;
    }
    if (announcements.length === 0 && (announcementsQuery.isPending || announcementsQuery.isFetching)) {
      return;
    }
    const found = announcements.find((a: CustomerAnnouncement) => a.id === idNum);
    if (found) {
      setSelected(found);
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.delete("openAnnouncement");
        return next;
      }, { replace: true });
      return;
    }
    if (!announcementsQuery.isPending && !announcementsQuery.isFetching) {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.delete("openAnnouncement");
        return next;
      }, { replace: true });
    }
  }, [
    tab,
    openAnnouncementParam,
    announcements,
    announcementsQuery.isPending,
    announcementsQuery.isFetching,
    setSearchParams,
  ]);

  const onMarkOneRead = (notificationId: number, isUnread: boolean) => {
    if (!isUnread || !authServerUserId) return;
    markOneRead(notificationId);
    void customerNotificationService
      .markRead(notificationId, { recipientAuthServerUserId: authServerUserId })
      .catch(() => {
        // Keep optimistic state; next periodic sync will reconcile.
      });
  };

  const onMarkAllRead = () => {
    if (!authServerUserId || unreadCount <= 0) return;
    markAllRead();
    void customerNotificationService
      .markAllRead({ recipientAuthServerUserId: authServerUserId })
      .catch(() => {
        // Keep optimistic state; next periodic sync will reconcile.
      });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Notification type">
        {(
          [
            { key: "activity", label: "Activity", badge: unreadCount },
            { key: "announcements", label: "Announcements", badge: 0 },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setSearchParams({ tab: t.key })}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              tab === t.key
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
            {t.badge > 0 ? (
              <span
                className={cn(
                  "rounded-full px-1.5 text-[11px] font-semibold tabular-nums",
                  tab === t.key ? "bg-primary-foreground/20" : "bg-primary/10 text-primary",
                )}
              >
                {t.badge}
              </span>
            ) : null}
          </button>
        ))}
      </div>      {tab === "activity" ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1 rounded-full border border-border bg-card p-1">
              {(
                [
                  { value: false, label: "All" },
                  { value: true, label: "Unread" },
                ] as const
              ).map((o) => (
                <button
                  key={o.label}
                  type="button"
                  onClick={() => setOnlyUnread(o.value)}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                    onlyUnread === o.value
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="text-sm font-medium text-primary hover:underline disabled:cursor-default disabled:text-muted-foreground disabled:no-underline"
              onClick={onMarkAllRead}
              disabled={unreadCount <= 0}
            >
              {unreadCount > 0 ? `Mark all as read (${unreadCount})` : "You're all caught up"}
            </button>
          </div>          {showActivityLoading ? (
            <ul className="space-y-2">
              {Array.from({ length: 4 }).map((_, idx) => (
                <li
                  key={`activity-skeleton-${idx + 1}`}
                  className="rounded-2xl border border-border bg-card p-4 shadow-sm"
                >
                  <div className="h-14 animate-pulse rounded-md bg-muted" />
                </li>
              ))}
            </ul>
          ) : syncError ? (
            <p className="text-sm text-destructive">
              {syncError}
            </p>
          ) : visibleRows.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border py-16 text-center">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-muted">
                <Megaphone className="size-6 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">
                  {onlyUnread ? "No unread notifications" : "No activity notifications"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  You're all caught up. Check back later for updates.
                </p>
              </div>
            </div>
          ) : (
            <ul className="space-y-2">
              {visibleRows.map((n) => {
                const isUnread = isUnreadNotification(n);
                const category = notificationCategory(n);
                return (
                  <li key={n.id}>
                    <Link
                      to={appHref(toNotificationTargetPath(n))}
                      onClick={() => onMarkOneRead(n.id, isUnread)}
                      className={cn(
                        "flex gap-3 rounded-2xl border p-4 shadow-sm transition-colors hover:border-primary/30",
                        isUnread ? "border-primary/25 bg-primary/[0.04]" : "border-border bg-card",
                      )}
                    >
                      <NotificationCategoryIcon category={category} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p
                            className={cn(
                              "text-sm text-foreground",
                              isUnread ? "font-semibold" : "font-medium text-foreground/80",
                            )}
                          >
                            {n.title?.trim() || "Notification"}
                          </p>
                          {isUnread ? (
                            <span
                              className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"
                              aria-label="Unread"
                            />
                          ) : null}
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {n.body?.trim() || "Open for details."}
                        </p>
                        <p className="mt-2 text-xs text-muted-foreground">
                          {notificationCategoryLabel(category)} ·{" "}
                          {relativeTimeFromDateTime(n.createdAt)}
                        </p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </>      ) : (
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
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:bg-muted/80",
                )}
              >
                {t.label}
                {t.count > 0 ? (
                  <span
                    className={cn(
                      "ml-1.5 text-[10px]",
                      priorityTab === t.key
                        ? "text-primary-foreground/80"
                        : "text-muted-foreground",
                    )}
                  >
                    {t.count}
                  </span>
                ) : null}
              </button>
            ))}
          </div>

          {showAnnouncementsLoading ? (
            <ul className="space-y-3">
              {Array.from({ length: 4 }).map((_, idx) => (
                <li
                  key={`announcements-skeleton-${idx + 1}`}
                  className="rounded-xl border border-border bg-card p-5 shadow-sm"
                >
                  <div className="h-24 animate-pulse rounded-md bg-muted" />
                </li>
              ))}
            </ul>
          ) : !showAnnouncementsLoading && filteredAnnouncements.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border py-16 text-center">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-muted">
                <Megaphone className="size-6 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">
                  No announcements
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  You're all caught up. Check back later for updates.
                </p>
              </div>
            </div>
          ) : !showAnnouncementsLoading ? (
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
                        "group w-full cursor-pointer overflow-hidden rounded-xl border bg-card p-5 text-left transition-all hover:border-border hover:shadow-sm",
                        a.priority === "URGENT" && "border-destructive/30",
                        a.priority === "IMPORTANT" && "border-brass/40",
                        a.priority === "NORMAL" && "border-border",
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {a.priority === "URGENT" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
                              <AlertTriangle className="size-3" />
                              Urgent
                            </span>
                          ) : a.priority === "IMPORTANT" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-brass-soft px-2 py-0.5 text-xs font-medium text-brass-ink">
                              <AlertCircle className="size-3" />
                              Important
                            </span>
                          ) : (
                            <span className="text-xs font-medium text-muted-foreground">
                              General
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {relativeTimeFromDate(a.publishDate)}
                        </span>
                      </div>
                      <h3 className="mt-3 line-clamp-1 text-base font-semibold text-foreground">
                        {a.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                        {a.body}
                      </p>
                      {a.requiresAction === true ? (
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {isAnnouncementActionCompleted(a) ? (
                            <span className="inline-flex max-w-full items-center rounded-full border border-success/30 bg-success-soft px-2.5 py-0.5 text-[11px] font-semibold text-success">
                              {completedAnnouncementActionHeadline(a.actionType)}
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full border border-brass/40 bg-brass-soft px-2.5 py-0.5 text-[11px] font-semibold text-brass-ink">
                              Action required
                            </span>
                          )}
                        </div>
                      ) : null}
                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">
                          {formatFullDate(a.publishDate)}
                        </span>
                        <span className="flex items-center gap-1 text-xs font-medium text-primary group-hover:underline">
                          Read more
                          <ChevronRight className="size-3" />
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      )}

      <AnnouncementDetailDialog
        announcement={selected}
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      />
    </div>
  );
}
