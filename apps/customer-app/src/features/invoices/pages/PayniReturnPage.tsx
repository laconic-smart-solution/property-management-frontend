import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";

const DONE_TYPE = "payni-checkout-done" as const;

/**
 * Payni hosted-checkout callback target (opened in the payment popup).
 * Notifies the opener and closes — same pattern as the-pop.
 */
export function PayniReturnPage() {
  const [params] = useSearchParams();

  useEffect(() => {
    const payload = {
      type: DONE_TYPE,
      invoiceId: params.get("invoiceId") || "",
      transId: params.get("transId") || "",
      status: params.get("status") || "SUCCESS",
    };
    try {
      if (window.opener && !window.opener.closed) {
        window.opener.postMessage(payload, window.location.origin);
      }
    } catch {
      // ignore cross-window errors
    }
    const closeTimer = window.setTimeout(() => {
      window.close();
    }, 300);
    return () => window.clearTimeout(closeTimer);
  }, [params]);

  return (
    <main className="grid min-h-[50svh] place-items-center px-4 text-center text-muted-foreground">
      <p>Payment finished — you can close this window.</p>
    </main>
  );
}

export default PayniReturnPage;
