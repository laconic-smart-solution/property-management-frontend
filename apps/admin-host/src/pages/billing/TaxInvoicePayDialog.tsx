import { useEffect, useMemo, useState } from "react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  showToast,
} from "@repo/ui";
import { AlertCircle, CheckCircle2, Loader2, ShieldAlert } from "lucide-react";
import { axiosErrorMessage } from "@/shared/api/axios-error-message";
import {
  getTaxInvoiceTransactions,
  patchTaxInvoiceStatus,
  recordTaxInvoicePayment,
} from "@/shared/api/lily-tax-invoice-api";

export interface TaxInvoicePayDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoiceId: number | null;
  invoiceNumber?: string | null;
  grandTotal?: number | string | null;
  defaultAmount?: number | string | null;
  invoiceStatus?: string | null;
  customerName?: string | null;
  onSuccess?: () => void;
}

const PAYMENT_METHODS = [
  { value: "BANK_TRANSFER", label: "Bank transfer" },
  { value: "CASH", label: "Cash" },
  { value: "CREDIT_CARD", label: "Credit card" },
  { value: "PROMPTPAY", label: "PromptPay" },
  { value: "OTHER", label: "Other" },
] as const;

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatThb(val: number): string {
  return val.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function TaxInvoicePayDialog({
  open,
  onOpenChange,
  invoiceId,
  invoiceNumber,
  grandTotal: grandTotalProp,
  defaultAmount,
  invoiceStatus,
  customerName,
  onSuccess,
}: TaxInvoicePayDialogProps) {
  const [step, setStep] = useState<"form" | "confirm_paid">("form");
  const [amount, setAmount] = useState<string>("");
  const [paymentDate, setPaymentDate] = useState<string>(getTodayIsoDate());
  const [paymentMethod, setPaymentMethod] = useState<string>("BANK_TRANSFER");
  const [referenceNumber, setReferenceNumber] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [loadingTrx, setLoadingTrx] = useState<boolean>(false);
  const [alreadyPaid, setAlreadyPaid] = useState<number>(0);
  const [updatingPaidStatus, setUpdatingPaidStatus] = useState<boolean>(false);

  // Derive the actual invoice grand total:
  // Prefer grandTotalProp if provided; otherwise fallback to defaultAmount.
  // Safeguard: if defaultAmount was passed as remaining amount while alreadyPaid > 0,
  // prevent double-deduction by reconstructing total = defaultAmount + alreadyPaid.
  const grandTotal = useMemo(() => {
    if (grandTotalProp != null && Number(grandTotalProp) > 0) {
      return Number(grandTotalProp);
    }
    const def = Number(defaultAmount) || 0;
    if (alreadyPaid > 0 && def > 0 && def < alreadyPaid) {
      return def + alreadyPaid;
    }
    return def;
  }, [grandTotalProp, defaultAmount, alreadyPaid]);

  const remainingBalance = Math.max(0, grandTotal - alreadyPaid);

  useEffect(() => {
    if (open && invoiceId != null) {
      setStep("form");
      setPaymentDate(getTodayIsoDate());
      setPaymentMethod("BANK_TRANSFER");
      setReferenceNumber("");
      setNotes("");

      setLoadingTrx(true);
      getTaxInvoiceTransactions(invoiceId)
        .then((txs) => {
          const sum = txs.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
          setAlreadyPaid(sum);
          const actualTotal =
            grandTotalProp != null && Number(grandTotalProp) > 0
              ? Number(grandTotalProp)
              : (Number(defaultAmount) || 0) < sum && (Number(defaultAmount) || 0) > 0
              ? (Number(defaultAmount) || 0) + sum
              : Number(defaultAmount) || 0;
          const rem = Math.max(0, actualTotal - sum);
          setAmount(rem > 0 ? rem.toFixed(2) : "");
        })
        .catch(() => {
          setAlreadyPaid(0);
          const fallbackTotal = Number(grandTotalProp) || Number(defaultAmount) || 0;
          setAmount(fallbackTotal > 0 ? fallbackTotal.toFixed(2) : "");
        })
        .finally(() => {
          setLoadingTrx(false);
        });
    } else {
      setStep("form");
      setAlreadyPaid(0);
      setAmount("");
    }
  }, [open, invoiceId, grandTotalProp, defaultAmount]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (invoiceId == null) return;

    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      showToast.error({
        title: "Invalid amount",
        description: "Please enter a valid amount greater than 0.",
      });
      return;
    }

    if (numAmount > remainingBalance + 0.001) {
      showToast.error({
        title: "Amount exceeds remaining balance",
        description: `Maximum payable amount for this invoice is ${formatThb(remainingBalance)} THB.`,
      });
      return;
    }

    if (!paymentDate?.trim()) {
      showToast.error({
        title: "Payment date required",
        description: "Please specify which day the payment was made.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await recordTaxInvoicePayment(invoiceId, {
        amount: numAmount,
        paymentDate: paymentDate.trim(),
        paymentMethod: paymentMethod || undefined,
        referenceNumber: referenceNumber.trim() || undefined,
        notes: notes.trim() || undefined,
      });

      const isFullyPaid = res.fullyPaid || res.paymentStatus === "FULLY_PAID";
      const isInvoiceAlreadyPaid =
        (invoiceStatus ?? "").trim().toUpperCase() === "PAID" ||
        res.invoice?.status === "PAID";

      // If invoice reached FULLY_PAID and status is not yet PAID, switch to confirm_paid step right in this dialog!
      if (isFullyPaid && !isInvoiceAlreadyPaid) {
        setStep("confirm_paid");
      } else if (isFullyPaid) {
        showToast.success({
          title: "Payment recorded",
          description: `Payment of ${formatThb(numAmount)} THB recorded. Invoice is fully paid.`,
        });
        onOpenChange(false);
        onSuccess?.();
      } else {
        showToast.success({
          title: "Partial payment recorded",
          description: `Payment of ${formatThb(numAmount)} THB recorded. Payment status: Partial Paid (Remaining: ${formatThb(res.remainingAmount ?? (remainingBalance - numAmount))} THB).`,
        });
        onOpenChange(false);
        onSuccess?.();
      }
    } catch (err: unknown) {
      showToast.error({
        title: "Could not record payment",
        description: axiosErrorMessage(err, "Failed to submit payment"),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmChangeStatusToPaid = async () => {
    if (invoiceId == null) return;
    setUpdatingPaidStatus(true);
    try {
      await patchTaxInvoiceStatus(invoiceId, "PAID");
      showToast.success({
        title: "Invoice status updated to PAID",
        description: "The invoice status has been changed to PAID. You can now generate a tax invoice / receipt.",
      });
      onOpenChange(false);
      onSuccess?.();
    } catch (err: unknown) {
      showToast.error({
        title: "Could not update status",
        description: axiosErrorMessage(err, "Failed to change status to PAID"),
      });
    } finally {
      setUpdatingPaidStatus(false);
    }
  };

  const handleDismissPaidPrompt = () => {
    onOpenChange(false);
    showToast.info({
      title: "Invoice status unchanged",
      description: "Payment status is Fully Paid. Remember that invoice status must be changed to PAID before generating a tax invoice.",
    });
    onSuccess?.();
  };

  const invLabel = invoiceNumber?.trim() || (invoiceId != null ? `#${invoiceId}` : "invoice");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        {step === "confirm_paid" ? (
          <div className="space-y-4">
            <DialogHeader>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <DialogTitle className="text-emerald-800 dark:text-emerald-300">
                  Payment Complete!
                </DialogTitle>
              </div>
              <DialogDescription>
                Invoice <span className="font-semibold text-foreground">{invLabel}</span> is now fully paid.
              </DialogDescription>
            </DialogHeader>

            {/* Warning Message Box */}
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="size-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold text-sm">
                    Warning: Invoice status must be changed to PAID
                  </p>
                  <p className="text-xs leading-relaxed text-amber-900/90 dark:text-amber-200/90">
                    The payment is complete for this invoice (Payment status: <strong>Fully Paid</strong>). The invoice status has to change to <strong>"PAID"</strong> because you cannot generate a tax invoice unless the invoice status changes to PAID.
                  </p>
                </div>
              </div>
              <p className="text-xs font-medium text-amber-950 dark:text-amber-100 pt-1 border-t border-amber-200 dark:border-amber-900">
                Do you want to change the invoice status to "PAID" now?
              </p>
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={updatingPaidStatus}
                onClick={handleDismissPaidPrompt}
              >
                Later (Keep status)
              </Button>
              <Button
                type="button"
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                disabled={updatingPaidStatus}
                onClick={handleConfirmChangeStatusToPaid}
              >
                {updatingPaidStatus ? (
                  <>
                    <Loader2 className="mr-1.5 size-4 animate-spin" />
                    Updating…
                  </>
                ) : (
                  "Change invoice status to PAID"
                )}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>Record payment</DialogTitle>
              <DialogDescription>
                Record payment for <span className="font-semibold text-foreground">{invLabel}</span>
                {customerName ? (
                  <>
                    {" "}
                    (customer: <span className="text-foreground">{customerName}</span>)
                  </>
                ) : null}
                .
              </DialogDescription>
            </DialogHeader>

            {/* Balance Overview Card */}
            <div className="mt-3 rounded-lg border border-stone-200 bg-stone-50/70 p-3 text-xs dark:border-stone-800 dark:bg-stone-900/60">
              <div className="flex items-center justify-between pb-1.5 border-b border-stone-200/80 dark:border-stone-800">
                <span className="text-muted-foreground">Invoice Grand Total</span>
                <span className="font-semibold text-foreground">{formatThb(grandTotal)} THB</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-stone-200/80 dark:border-stone-800">
                <span className="text-muted-foreground">Already Paid</span>
                <span className="font-medium text-emerald-700 dark:text-emerald-400">
                  {loadingTrx ? "Loading…" : `${formatThb(alreadyPaid)} THB`}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1.5">
                <span className="font-medium text-foreground">Remaining Payable</span>
                <span className="font-bold text-primary">
                  {loadingTrx ? "Loading…" : `${formatThb(remainingBalance)} THB`}
                </span>
              </div>
            </div>

            {remainingBalance <= 0 && !loadingTrx ? (
              <div className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-800 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900">
                <CheckCircle2 className="size-4 shrink-0" />
                <span>This invoice is already fully paid. No further payments can be recorded.</span>
              </div>
            ) : null}

            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="pay-amount">
                    Amount paid (THB) <span className="text-destructive">*</span>
                  </Label>
                  {remainingBalance > 0 && Number(amount) !== remainingBalance ? (
                    <button
                      type="button"
                      onClick={() => setAmount(remainingBalance.toFixed(2))}
                      className="text-[11px] font-medium text-primary hover:underline cursor-pointer"
                    >
                      Pay full remaining ({formatThb(remainingBalance)})
                    </button>
                  ) : null}
                </div>
                <Input
                  id="pay-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={remainingBalance > 0 ? remainingBalance : undefined}
                  required
                  disabled={submitting || remainingBalance <= 0}
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  autoFocus
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pay-date">
                  Payment date (which day) <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="pay-date"
                  type="date"
                  required
                  disabled={submitting}
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pay-method">Payment method</Label>
                <Select
                  value={paymentMethod}
                  onValueChange={setPaymentMethod}
                  disabled={submitting}
                >
                  <SelectTrigger id="pay-method" className="w-full">
                    <SelectValue placeholder="Select method" />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map((m) => (
                      <SelectItem key={m.value} value={m.value}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pay-ref">Reference # / Transfer ref (optional)</Label>
                <Input
                  id="pay-ref"
                  type="text"
                  disabled={submitting}
                  placeholder="e.g. TRX-20260907-001 or slip ref"
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pay-notes">Notes (optional)</Label>
                <Textarea
                  id="pay-notes"
                  rows={2}
                  disabled={submitting}
                  placeholder="Internal notes or customer transfer details..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting || remainingBalance <= 0}>
                {submitting ? (
                  <>
                    <Loader2 className="mr-1.5 size-4 animate-spin" />
                    Recording…
                  </>
                ) : (
                  "Confirm payment"
                )}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
