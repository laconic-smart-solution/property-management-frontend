import { useMemo } from "react";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { resolveAuthServerUserId } from "@customer-app/shared/lib/customer-auth-server-user-id";
import { useCustomerInvoicesPage } from "@customer-app/shared/queries/customer-invoice.query";
import { useMyConversations } from "@customer-app/shared/queries/customer-support-chat.query";
import { useCustomerNotificationStore } from "@customer-app/shared/providers/customer-notification.store";
import { isCustomerTaxInvoiceUnpaidForModifyCancel } from "@customer-app/shared/types/customer-invoice.types";

export type CustomerNavBadges = {
  unreadMessages: number;
  unreadNotifications: number;
  /** Unpaid invoices on the first page of results (same page the dashboard loads). */
  unpaidInvoices: number;
};

/** Counts shown as small badges in the header and the mobile tab bar. Only call when signed in. */
export function useCustomerNavBadges(): CustomerNavBadges {
  const session = useAuthSession();
  const userId = resolveAuthServerUserId(session);
  const conversations = useMyConversations(userId);
  const invoices = useCustomerInvoicesPage({ pageNumber: 1, pageSize: 20 });
  const unreadNotifications = useCustomerNotificationStore((s) => s.unreadCount);

  const unreadMessages = useMemo(
    () =>
      (conversations.data ?? []).reduce(
        (sum, c) => sum + Math.max(0, c.unreadForCustomer ?? 0),
        0,
      ),
    [conversations.data],
  );

  const unpaidInvoices = useMemo(
    () =>
      (invoices.data?.data ?? []).filter((row) =>
        isCustomerTaxInvoiceUnpaidForModifyCancel(row.status),
      ).length,
    [invoices.data?.data],
  );

  return { unreadMessages, unreadNotifications, unpaidInvoices };
}
