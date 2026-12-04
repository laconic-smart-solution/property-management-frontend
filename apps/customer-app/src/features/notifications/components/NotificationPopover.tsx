import { Bell } from "lucide-react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Skeleton,
} from "@repo/ui";
import { NotificationCategoryIcon } from "./NotificationCategoryIcon";
import { notificationCategory } from "../lib/notification-category";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { resolveAuthServerUserId } from "@customer-app/shared/lib/customer-auth-server-user-id";
import { isUnreadNotification, relativeTimeFromDateTime } from "@customer-app/shared/lib/customer-notification.utils";
import { toNotificationTargetPath } from "@customer-app/shared/lib/customer-notification.utils";
import { useCustomerNotificationStore } from "@customer-app/shared/providers/customer-notification.store";
import { customerNotificationService } from "@customer-app/shared/services/customer-notification.service";


export function NotificationPopover() {  const session = useAuthSession();
  const authServerUserId = resolveAuthServerUserId(session);
  const rows = useCustomerNotificationStore((s) => s.notifications).slice(0, 5);
  const unreadCount = useCustomerNotificationStore((s) => s.unreadCount);
  const isHydrating = useCustomerNotificationStore((s) => s.isHydrating);
  const syncError = useCustomerNotificationStore((s) => s.error);
  const markOneRead = useCustomerNotificationStore((s) => s.markOneRead);

  const onOpenNotification = useCallback(
    (notificationId: number, isUnread: boolean) => {
      if (!isUnread) return;
      if (!authServerUserId) return;

      markOneRead(notificationId);
      void customerNotificationService
        .markRead(notificationId, { recipientAuthServerUserId: authServerUserId })
        .catch(() => {
          // Keep optimistic state; next periodic sync will reconcile.
        });
    },
    [authServerUserId, markOneRead],
  );

  const markAllRead = useCustomerNotificationStore((s) => s.markAllRead);
  const onMarkAllRead = useCallback(() => {
    if (!authServerUserId || unreadCount <= 0) return;
    markAllRead();
    void customerNotificationService
      .markAllRead({ recipientAuthServerUserId: authServerUserId })
      .catch(() => {
        // Keep optimistic state; next periodic sync will reconcile.
      });
  }, [authServerUserId, unreadCount, markAllRead]);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Notifications"
        >
          <span className="relative">
            <Bell className="size-5" />
            {unreadCount > 0 ? (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-0.5 text-[10px] font-bold text-destructive-foreground">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            ) : null}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(360px,calc(100vw-1.5rem))] p-0">
        <div className="flex items-start justify-between gap-3 border-b px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-foreground">Notifications</p>
            <p className="text-xs text-muted-foreground">
              {unreadCount > 0 ? `${unreadCount} unread` : "You're all caught up"}
            </p>
          </div>
          {unreadCount > 0 ? (
            <button
              type="button"
              className="text-xs font-medium text-primary hover:underline"
              onClick={onMarkAllRead}
            >
              Mark all read
            </button>
          ) : null}
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {isHydrating ? (
            <div className="space-y-2 p-2">
              <Skeleton className="h-14 w-full rounded-lg" />
              <Skeleton className="h-14 w-full rounded-lg" />
              <Skeleton className="h-14 w-full rounded-lg" />
            </div>
          ) : syncError ? (
            <p className="p-3 text-sm text-destructive">{syncError}</p>
          ) : rows.length === 0 ? (
            <p className="p-3 text-sm text-muted-foreground">No notifications yet.</p>
          ) : (
            <ul className="space-y-1">
              {rows.map((n) => {
                const isUnread = isUnreadNotification(n);
                return (
                  <li key={n.id}>
                    <Link
                      to={appHref(toNotificationTargetPath(n))}
                      className="block rounded-lg px-3 py-2 hover:bg-accent"
                      onClick={() => onOpenNotification(n.id, isUnread)}
                    >
                      <div className="flex items-start gap-3">
                        <NotificationCategoryIcon
                          category={notificationCategory(n)}
                          className="size-8 rounded-lg"
                        />
                        <div className="min-w-0 flex-1">
                          <p
                            className={`line-clamp-1 text-sm text-foreground ${isUnread ? "font-semibold" : "font-medium"}`}
                          >
                            {n.title?.trim() || "Notification"}
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                            {n.body?.trim() || "Open notifications for details."}
                          </p>
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            {relativeTimeFromDateTime(n.createdAt)}
                          </p>
                        </div>
                        {isUnread ? (
                          <span
                            className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"
                            aria-label="Unread"
                          />
                        ) : null}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="border-t p-2">
          <Button asChild variant="outline" className="w-full">
            <Link to={appHref("notifications")}>View more</Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
