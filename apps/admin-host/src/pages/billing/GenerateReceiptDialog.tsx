import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Button,
  cn,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Label,
  RadioGroup,
  RadioGroupItem,
} from "@repo/ui";
import { FilePlus2, FileText } from "lucide-react";
import type { InvcTrxDto } from "@/shared/api/lily-tax-invoice-api";
import { formatThb } from "@/shared/api/lily-memo-api";
import { RECEIPT_VARIANTS, type ReceiptVariantId } from "./receipt-variant";

export interface GenerateReceiptDialogProps {
  variant: ReceiptVariantId;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoiceId: number;
  invoiceNumber?: string | null;
  transactions: InvcTrxDto[];
}

function TransactionSummary({ trx }: { trx: InvcTrxDto }) {
  return (
    <div className="min-w-0 flex-1 space-y-1 text-xs font-normal text-stone-600">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-sm font-semibold text-emerald-700">
          ฿{formatThb(trx.amount)}
        </span>
        <span className="rounded bg-stone-200/80 px-2 py-0.5 text-[11px] font-medium text-stone-700">
          {trx.paymentDate}
        </span>
      </div>
      <div>
        TRX #{trx.id}
        {trx.paymentMethod ? ` · ${trx.paymentMethod}` : null}
      </div>
      {trx.referenceNumber ? (
        <div className="break-all font-mono text-[11px]">
          Ref #: {trx.referenceNumber}
        </div>
      ) : null}
      {trx.notes ? (
        <div className="italic">&quot;{trx.notes}&quot;</div>
      ) : null}
    </div>
  );
}

/** Pick the payment transaction a receipt is generated from, then open the receipt form. */
export function GenerateReceiptDialog({
  variant: variantId,
  open,
  onOpenChange,
  invoiceId,
  invoiceNumber,
  transactions,
}: GenerateReceiptDialogProps) {
  const navigate = useNavigate();
  const variant = RECEIPT_VARIANTS[variantId];
  const [selectedId, setSelectedId] = useState("");

  // Generating again for a transaction with a receipt would overwrite that receipt.
  const hasSelectable = transactions.some((t) => !variant.receiptOf(t));

  useEffect(() => {
    if (!open) return;
    const selectable = transactions.filter((t) => !variant.receiptOf(t));
    setSelectedId(selectable.length === 1 ? String(selectable[0].id) : "");
  }, [open, transactions, variant]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{variant.generateLabel}</DialogTitle>
          <DialogDescription>
            {hasSelectable
              ? "Select the payment transaction to generate a receipt for"
              : "Every payment transaction already has a receipt"}
            {" — "}
            {invoiceNumber?.trim() || `Invoice #${invoiceId}`}
          </DialogDescription>
        </DialogHeader>

        <RadioGroup
          value={selectedId}
          onValueChange={setSelectedId}
          aria-label="Payment transaction"
          className="grid max-h-[50vh] gap-2 overflow-y-auto p-0.5"
        >
          {transactions.map((trx) => {
            const existing = variant.receiptOf(trx);
            if (existing) {
              return (
                <div
                  key={trx.id}
                  className="space-y-2 rounded-lg border border-stone-200 bg-stone-50 p-3"
                >
                  <TransactionSummary trx={trx} />
                  <Link
                    to={`${variant.detailPath}/${existing.id}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 hover:underline"
                  >
                    <FileText className="size-3" />
                    Receipt #{existing.number || existing.id}
                  </Link>
                </div>
              );
            }
            const value = String(trx.id);
            const inputId = `generate-receipt-trx-${trx.id}`;
            return (
              <Label
                key={trx.id}
                htmlFor={inputId}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-lg border bg-white p-3 transition-colors",
                  selectedId === value
                    ? "border-stone-400 bg-stone-50 ring-1 ring-stone-300/80"
                    : "border-stone-200 hover:border-stone-300",
                )}
              >
                <RadioGroupItem
                  value={value}
                  id={inputId}
                  className="mt-0.5 shrink-0"
                />
                <TransactionSummary trx={trx} />
              </Label>
            );
          })}
        </RadioGroup>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!selectedId}
            onClick={() =>
              navigate(
                `${variant.editorPath}?fromInvoiceId=${invoiceId}&fromTrxId=${selectedId}`,
              )
            }
          >
            <FilePlus2 className="size-4" />
            Generate receipt
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
