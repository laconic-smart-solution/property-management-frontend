import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import { extractApiErrorMessage } from "@repo/booking-reservation";
import { useCheckoutMyInvoice } from "@customer-app/shared/queries/customer-invoice.query";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";
import {
  openPayniCheckoutWindow,
  watchPayniInvoicePaid,
} from "@customer-app/shared/utils/payni-checkout";

/**
 * Start Payni hosted checkout for an invoice. When the browser blocks the popup, the
 * checkout URL is kept in `fallbackUrl` so the page can render a manual "Open payment page"
 * link (see `PayniPopupBlockedNotice`). Payment status is polled either way.
 */
export function usePayniInvoicePayment() {
  const qc = useQueryClient();
  const checkout = useCheckoutMyInvoice();
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);

  async function pay(invoiceId: number) {
    try {
      const res = await checkout.mutateAsync({ invoiceId });
      const url = res.redirectUrl?.trim();
      if (!url) {
        showToast.error({
          title: "Payment link not ready",
          description:
            "We could not open the payment page. Try again shortly or contact support.",
        });
        return;
      }
      const popup = openPayniCheckoutWindow(url);
      if (popup) {
        setFallbackUrl(null);
        showToast.success({ title: "Complete payment in the Payni window" });
      } else {
        setFallbackUrl(url);
        showToast.error({
          title: "Pop-up blocked",
          description: "Use Open payment page to continue to checkout.",
        });
      }
      watchPayniInvoicePaid({
        invoiceId,
        popup,
        onPaid: () => {
          setFallbackUrl(null);
          showToast.success({ title: "Payment received" });
          void qc.invalidateQueries({ queryKey: customerKeys.all });
        },
      });
    } catch (e: unknown) {
      showToast.error({
        title: "Could not start payment",
        description: extractApiErrorMessage(e),
      });
    }
  }

  return {
    pay,
    isPending: checkout.isPending,
    fallbackUrl,
    dismissFallback: () => setFallbackUrl(null),
  };
}
