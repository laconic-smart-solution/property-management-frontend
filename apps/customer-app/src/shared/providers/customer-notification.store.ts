import { create } from "zustand";
import { isUnreadNotification } from "@customer-app/shared/lib/customer-notification.utils";
import type {
  CustomerNotification,
  CustomerNotificationStatus,
} from "@customer-app/shared/types/customer-notification.types";

type CustomerNotificationState = {
  notifications: CustomerNotification[];
  unreadCount: number;
  isHydrating: boolean;
  error: string | null;
  setHydrating: (next: boolean) => void;
  setError: (message: string | null) => void;
  replaceFromApi: (rows: CustomerNotification[]) => void;
  upsertRealtime: (row: CustomerNotification) => void;
  markOneRead: (notificationId: number) => void;
  markAllRead: () => void;
  clear: () => void;
};

function sortByNewest(rows: CustomerNotification[]): CustomerNotification[] {
  return [...rows].sort((a, b) => {
    const aTs = new Date(a.createdAt ?? 0).getTime();
    const bTs = new Date(b.createdAt ?? 0).getTime();
    return bTs - aTs;
  });
}

function countUnread(rows: CustomerNotification[]): number {
  return rows.filter((r) => isUnreadNotification(r)).length;
}

export const useCustomerNotificationStore = create<CustomerNotificationState>(
  (set) => ({
    notifications: [],
    unreadCount: 0,
    isHydrating: false,
    error: null,

    setHydrating: (next) => set({ isHydrating: next }),
    setError: (message) => set({ error: message }),

    replaceFromApi: (rows) => {
      const merged = sortByNewest(rows);
      set({
        notifications: merged,
        unreadCount: countUnread(merged),
        isHydrating: false,
        error: null,
      });
    },

    upsertRealtime: (row) =>
      set((state) => {
        const next = new Map<number, CustomerNotification>();
        for (const item of state.notifications) next.set(item.id, item);
        next.set(row.id, { ...(next.get(row.id) ?? {}), ...row });
        const merged = sortByNewest([...next.values()]);
        return {
          notifications: merged,
          unreadCount: countUnread(merged),
        };
      }),

    markOneRead: (notificationId) =>
      set((state) => {
        const readStatus: CustomerNotificationStatus = "READ";
        const updated = state.notifications.map((item) =>
          item.id === notificationId ? { ...item, status: readStatus } : item,
        );
        return {
          notifications: updated,
          unreadCount: countUnread(updated),
        };
      }),

    markAllRead: () =>
      set((state) => {
        const readStatus: CustomerNotificationStatus = "READ";
        const updated = state.notifications.map((item) => ({
          ...item,
          status: readStatus,
        }));
        return {
          notifications: updated,
          unreadCount: 0,
        };
      }),

    clear: () =>
      set({
        notifications: [],
        unreadCount: 0,
        isHydrating: false,
        error: null,
      }),
  }),
);
