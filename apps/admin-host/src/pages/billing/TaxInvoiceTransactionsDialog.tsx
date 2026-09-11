import { useEffect, useState } from "react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@repo/ui";
import {
  Calendar,
  CheckCircle2,
  CreditCard,
  FileText,
  History,
  Loader2,
  Receipt,
} from "lucide-react";
import {
  getTaxInvoiceTransactions,
  type InvcTrxDto,
} from "@/shared/api/lily-tax-invoice-api";
import { axiosErrorMessage } from "@/shared/api/axios-error-message";

export interface TaxInvoiceTransactionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoiceId: number | null;
  invoiceNumber?: string | null;
  customerName?: string | null;
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  BANK_TRANSFER: "Bank transfer",
  CASH: "Cash",
  CREDIT_CARD: "Credit card",
  PROMPTPAY: "PromptPay",
  OTHER: "Other",
};

function formatMoneyThb(value: string | number | null | undefined): string {
  if (value == null) return "—";
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return String(value);
  return new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
    maximumFractionDigits: 2,
  }).format(n);
}

function formatDisplayDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatIsoInstant(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function TaxInvoiceTransactionsDialog({
  open,
  onOpenChange,
  invoiceId,
  invoiceNumber,
  customerName,
}: TaxInvoiceTransactionsDialogProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<InvcTrxDto[]>([]);

  const fetchTransactions = async () => {
    if (invoiceId == null || invoiceId <= 0) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getTaxInvoiceTransactions(invoiceId);
      setTransactions(data);
    } catch (err) {
      setError(axiosErrorMessage(err, "Failed to load transaction history"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && invoiceId != null && invoiceId > 0) {
      void fetchTransactions();
    } else if (!open) {
      setTransactions([]);
      setError(null);
    }
  }, [open, invoiceId]);

  const totalPaid = transactions.reduce((sum, t) => {
    const amt = typeof t.amount === "number" ? t.amount : Number(t.amount);
    return sum + (Number.isFinite(amt) ? amt : 0);
  }, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <History className="size-5 text-indigo-600" />
            Transaction History
          </DialogTitle>
          <DialogDescription>
            Payment records for{" "}
            <span className="font-semibold text-foreground">
              {invoiceNumber?.trim() || (invoiceId ? `Invoice #${invoiceId}` : "Invoice")}
            </span>
            {customerName ? (
              <>
                {" "}
                — <span className="text-muted-foreground">{customerName}</span>
              </>
            ) : null}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Loader2 className="size-8 animate-spin text-primary" />
            <p className="mt-2 text-sm">Loading transaction history…</p>
          </div>
        ) : error ? (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-center">
            <p className="text-sm text-destructive">{error}</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={() => void fetchTransactions()}
            >
              Try again
            </Button>
          </div>
        ) : transactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-stone-200 bg-stone-50/50 py-12 text-center">
            <Receipt className="size-10 text-stone-300" />
            <p className="mt-3 text-sm font-medium text-stone-700">
              No transactions recorded yet
            </p>
            <p className="mt-1 text-xs text-stone-500">
              Payment transactions recorded for this invoice will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* KPI Summary Card */}
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-stone-200 bg-stone-50/80 p-3.5">
              <div>
                <p className="text-xs font-medium text-stone-500">Total Payments</p>
                <p className="mt-0.5 text-lg font-bold text-stone-900">
                  {transactions.length} {transactions.length === 1 ? "record" : "records"}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-stone-500">Total Amount Paid</p>
                <p className="mt-0.5 text-lg font-bold text-emerald-700 dark:text-emerald-400">
                  {formatMoneyThb(totalPaid)}
                </p>
              </div>
            </div>

            {/* Transactions List */}
            <div className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-card overflow-hidden">
              {transactions.map((trx) => {
                const methodLabel =
                  trx.paymentMethod && PAYMENT_METHOD_LABELS[trx.paymentMethod]
                    ? PAYMENT_METHOD_LABELS[trx.paymentMethod]
                    : trx.paymentMethod || "Payment";

                return (
                  <div
                    key={trx.id}
                    className="p-4 transition-colors hover:bg-stone-50/60"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-stone-900">
                            TRX #{trx.id}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                            <CheckCircle2 className="size-3" />
                            {trx.status || "SUCCESS"}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-600">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="size-3.5 text-stone-400" />
                            Paid: {formatDisplayDate(trx.paymentDate)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <CreditCard className="size-3.5 text-stone-400" />
                            {methodLabel}
                          </span>
                          {trx.referenceNumber ? (
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-stone-500">
                              <FileText className="size-3.5 text-stone-400" />
                              Ref: {trx.referenceNumber}
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="font-mono text-base font-bold text-emerald-700 dark:text-emerald-400">
                          {formatMoneyThb(trx.amount)}
                        </div>
                        {trx.createdAt ? (
                          <div className="mt-0.5 text-[11px] text-stone-400">
                            Recorded {formatIsoInstant(trx.createdAt)}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {trx.notes ? (
                      <div className="mt-2.5 rounded bg-stone-100/70 px-2.5 py-1.5 text-xs italic text-stone-700">
                        &ldquo;{trx.notes}&rdquo;
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <DialogFooter className="mt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
