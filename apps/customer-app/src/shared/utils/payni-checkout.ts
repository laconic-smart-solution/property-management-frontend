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
 * Automatically triggers confirmation when the checkout popup is closed or window regains focus.
 */
export function watchPayniInvoicePaid(options: WatchPayniInvoicePaidOptions): () => void {
  const intervalMs = options.intervalMs ?? 1500;
  const maxTicks = options.maxTicks ?? 120;
  const maxClosedTicks = 6;
  let ticks = 0;
  let closedTicks = 0;
  let stopped = false;
  let inFlight = false;
  let timer: number | null = null;

  const stop = () => {
    if (stopped) return;
    stopped = true;
    if (timer != null) {
      window.clearInterval(timer);
      timer = null;
    }
    if (typeof window !== "undefined") {
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    }
  };

  const check = async () => {
    if (stopped || inFlight) return;
    inFlight = true;
    ticks += 1;
    const isClosed = Boolean(options.popup?.closed);
    if (isClosed) {
      closedTicks += 1;
    }

    try {
      // Proactively ask lily-backend to sync status from Payni and record invc_trx
      await customerInvoiceService.confirmPaymentMine(options.invoiceId);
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
    } finally {
      inFlight = false;
    }

    if (isClosed && closedTicks >= maxClosedTicks) {
      stop();
      return;
    }
    if (ticks >= maxTicks) {
      stop();
      options.onTimeout?.();
    }
  };

  const onFocusOrVisible = () => {
    if (stopped) return;
    void check();
  };

  if (typeof window !== "undefined") {
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);
  }

  timer = window.setInterval(() => {
    void check();
  }, intervalMs);
  void check();

  return stop;
}
