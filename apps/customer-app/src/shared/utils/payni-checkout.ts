import { customerInvoiceService } from "@customer-app/shared/services/customer-invoice.service";

const DONE_TYPE = "payni-checkout-done";

export type PayniCheckoutDoneMessage = {
  type: typeof DONE_TYPE;
  invoiceId?: string;
  transId?: string;
  status?: string;
};

export function isPayniCheckoutDone(
  data: unknown,
): data is PayniCheckoutDoneMessage {
  return (
    !!data &&
    typeof data === "object" &&
    (data as PayniCheckoutDoneMessage).type === DONE_TYPE
  );
}

/**
 * Open New Payni hosted checkout (`/pay`) in a centered popup (same pattern as the-pop / Payni demo).
 */
export function openPayniCheckoutWindow(redirectUrl: string): Window | null {
  const url = redirectUrl.trim();
  if (!url) return null;
  const w = 520;
  const h = 720;
  const left = Math.max(
    0,
    Math.round(window.screenX + (window.outerWidth - w) / 2),
  );
  const top = Math.max(
    0,
    Math.round(window.screenY + (window.outerHeight - h) / 2),
  );
  return window.open(
    url,
    "payni_checkout",
    `popup=yes,width=${w},height=${h},left=${left},top=${top},scrollbars=yes,resizable=yes,noopener=no`,
  );
}

/**
 * Wait until the popup posts {@link DONE_TYPE}, closes, or {@code timeoutMs} elapses.
 */
export function waitForPayniCheckout(
  popup: Window | null,
  timeoutMs = 15 * 60_000,
): Promise<PayniCheckoutDoneMessage | null> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: PayniCheckoutDoneMessage | null) => {
      if (settled) return;
      settled = true;
      window.removeEventListener("message", onMessage);
      window.clearInterval(closePoll);
      window.clearTimeout(timer);
      resolve(value);
    };
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (isPayniCheckoutDone(event.data)) finish(event.data);
    };
    window.addEventListener("message", onMessage);
    const closePoll = window.setInterval(() => {
      if (popup && popup.closed) finish(null);
    }, 500);
    const timer = window.setTimeout(() => finish(null), timeoutMs);
  });
}

export type WatchPayniInvoicePaidOptions = {
  invoiceId: number;
  /** Poll interval ms (default 1500). */
  intervalMs?: number;
  /** Max polls (default 120 ≈ 3 minutes). */
  maxTicks?: number;
  popup?: Window | null;
  onPaid?: () => void;
  onTimeout?: () => void;
};

/**
 * Poll Lily invoice detail until status is PAID (Payni webhook settles on lily-backend).
 * Also confirms as soon as the Payni return page posts {@link DONE_TYPE}, or when the
 * checkout popup closes / the window regains focus.
 */
export function watchPayniInvoicePaid(
  options: WatchPayniInvoicePaidOptions,
): () => void {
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
      window.removeEventListener("message", onMessage);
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
      const detail = await customerInvoiceService.getMineDetailDto(
        options.invoiceId,
      );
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

  const onMessage = (event: MessageEvent) => {
    if (event.origin !== window.location.origin) return;
    if (!isPayniCheckoutDone(event.data)) return;
    const msgInvoice = event.data.invoiceId?.trim();
    if (
      msgInvoice &&
      msgInvoice !== String(options.invoiceId)
    ) {
      return;
    }
    void check();
  };

  if (typeof window !== "undefined") {
    window.addEventListener("focus", onFocusOrVisible);
    window.addEventListener("message", onMessage);
    document.addEventListener("visibilitychange", onFocusOrVisible);
  }

  timer = window.setInterval(() => {
    void check();
  }, intervalMs);
  void check();

  return stop;
}
