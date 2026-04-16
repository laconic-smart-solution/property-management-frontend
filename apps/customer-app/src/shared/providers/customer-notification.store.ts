import { create } from "zustand";
import type { CustomerNotification } from "@customer-app/shared/types/customer-notification.types";

type CustomerNotificationState = {
  notifications: CustomerNotification[];
  unreadCount: number;
  isHydrating: boolean;
  error: string | null;
  setHydrating: (next: boolean) => void;
  setError: (message: string | null) => void;
  replaceFromApi: (rows: CustomerNotification[]) => void;
  upsertRealtime: (row: CustomerNotification) => void;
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
  return rows.filter((r) => r.status === "UNREAD").length;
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

    clear: () =>
      set({
        notifications: [],
        unreadCount: 0,
        isHydrating: false,
        error: null,
      }),
  }),
);
