import { customerInvoiceService } from "@customer-app/shared/services/customer-invoice.service";

/**
 * Open New Payni hosted checkout (`/pay`) in a centered popup (same pattern as Payni demo merchant).
 */
export function openPayniCheckoutWindow(redirectUrl: string): Window | null {
  const url = redirectUrl.trim();
  if (!url) return null;
  const w = 480;
  const h = 720;
  const left = Math.round(window.screenX + (window.outerWidth - w) / 2);
  const top = Math.round(window.screenY + (window.outerHeight - h) / 2);
  return window.open(
    url,
    "payni_checkout",
    `popup=yes,width=${w},height=${h},left=${left},top=${top},scrollbars=yes,resizable=yes`,
  );
}

export type WatchPayniInvoicePaidOptions = {
  invoiceId: number;
  /** Poll interval ms (default 2000). */
  intervalMs?: number;
  /** Max polls (default 120 ≈ 4 minutes). */
  maxTicks?: number;
  popup?: Window | null;
  onPaid?: () => void;
  onTimeout?: () => void;
};

/**
 * Poll Lily invoice detail until status is PAID (Payni webhook settles on lily-backend).
 * Stops when paid, popup closed (one last check), or max ticks.
 */
export function watchPayniInvoicePaid(options: WatchPayniInvoicePaidOptions): () => void {
  const intervalMs = options.intervalMs ?? 2000;
  const maxTicks = options.maxTicks ?? 120;
  let ticks = 0;
  let stopped = false;

  const stop = () => {
    stopped = true;
    if (timer != null) {
      window.clearInterval(timer);
      timer = null;
    }
  };

  const check = async () => {
    if (stopped) return;
    ticks += 1;
    try {
      if (ticks % 3 === 0 || options.popup?.closed) {
        await customerInvoiceService.confirmPaymentMine(options.invoiceId);
      }
      const detail = await customerInvoiceService.getMineDetailDto(options.invoiceId);
      if (detail.status === "PAID") {
        stop();
        options.onPaid?.();
        try {
          if (options.popup && !options.popup.closed) options.popup.close();
        } catch {
          /* ignore */
        }
        return;
      }
    } catch {
      /* keep polling */
    }
    if (options.popup?.closed) {
      // Final check already attempted above; if still unpaid, stop quietly.
      stop();
      return;
    }
    if (ticks >= maxTicks) {
      stop();
      options.onTimeout?.();
    }
  };

  let timer: number | null = window.setInterval(() => {
    void check();
  }, intervalMs);
  void check();

  return stop;
}
