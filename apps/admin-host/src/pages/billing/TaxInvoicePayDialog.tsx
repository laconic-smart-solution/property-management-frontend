import { useEffect, useState } from "react";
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
import { Loader2 } from "lucide-react";
import { axiosErrorMessage } from "@/shared/api/axios-error-message";
import { recordTaxInvoicePayment } from "@/shared/api/lily-tax-invoice-api";

export interface TaxInvoicePayDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoiceId: number | null;
  invoiceNumber?: string | null;
  defaultAmount?: number | string | null;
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

export function TaxInvoicePayDialog({
  open,
  onOpenChange,
  invoiceId,
  invoiceNumber,
  defaultAmount,
  customerName,
  onSuccess,
}: TaxInvoicePayDialogProps) {
  const [amount, setAmount] = useState<string>("");
  const [paymentDate, setPaymentDate] = useState<string>(getTodayIsoDate());
  const [paymentMethod, setPaymentMethod] = useState<string>("BANK_TRANSFER");
  const [referenceNumber, setReferenceNumber] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (open) {
      const parsed =
        typeof defaultAmount === "number"
          ? String(defaultAmount)
          : defaultAmount != null && String(defaultAmount).trim() !== ""
            ? String(Number(defaultAmount) || "")
            : "";
      setAmount(parsed);
      setPaymentDate(getTodayIsoDate());
      setPaymentMethod("BANK_TRANSFER");
      setReferenceNumber("");
      setNotes("");
    }
  }, [open, defaultAmount]);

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

    if (!paymentDate?.trim()) {
      showToast.error({
        title: "Payment date required",
        description: "Please specify which day the payment was made.",
      });
      return;
    }

    setSubmitting(true);
    try {
      await recordTaxInvoicePayment(invoiceId, {
        amount: numAmount,
        paymentDate: paymentDate.trim(),
        paymentMethod: paymentMethod || undefined,
        referenceNumber: referenceNumber.trim() || undefined,
        notes: notes.trim() || undefined,
      });

      showToast.success({
        title: "Payment recorded",
        description: "The invoice and its repayment schedule have been marked as PAID.",
      });
      onOpenChange(false);
      onSuccess?.();
    } catch (err: unknown) {
      showToast.error({
        title: "Could not record payment",
        description: axiosErrorMessage(err, "Failed to submit payment"),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const invLabel = invoiceNumber?.trim() || (invoiceId != null ? `#${invoiceId}` : "invoice");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px]">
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
              . This will mark the invoice and any linked repayment schedule installment as PAID.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-1.5">
              <Label htmlFor="pay-amount">
                Amount paid (THB) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="pay-amount"
                type="number"
                step="0.01"
                min="0.01"
                required
                disabled={submitting}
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
            <Button type="submit" disabled={submitting}>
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
      </DialogContent>
    </Dialog>
  );
}
