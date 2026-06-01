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
  cn,
} from "@repo/ui";
import { Info } from "lucide-react";

type ThbFieldProps = {
  id: string;
  label: string;
  hint: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  optional?: boolean;
  disabled?: boolean;
};

function ThbAmountField({
  id,
  label,
  hint,
  value,
  onChange,
  placeholder = "0",
  optional = false,
  disabled = false,
}: ThbFieldProps) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
        {optional ? (
          <span className="ml-1.5 font-normal text-muted-foreground">(optional)</span>
        ) : null}
      </Label>
      <p className="text-xs text-muted-foreground">{hint}</p>
      <div className="relative mt-1">
        <span
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground"
          aria-hidden
        >
          ฿
        </span>
        <Input
          id={id}
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          className="h-11 pl-8 pr-12 tabular-nums"
        />
        <span
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground"
          aria-hidden
        >
          THB
        </span>
      </div>
    </div>
  );
}

export type NegotiateMaintenanceChargeDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  busy?: boolean;
  isUpdate?: boolean;
  customerChargeThb: string;
  onCustomerChargeThbChange: (value: string) => void;
  totalJobThb: string;
  onTotalJobThbChange: (value: string) => void;
  onConfirm: () => void;
};

export function NegotiateMaintenanceChargeDialog({
  open,
  onOpenChange,
  busy = false,
  isUpdate = false,
  customerChargeThb,
  onCustomerChargeThbChange,
  totalJobThb,
  onTotalJobThbChange,
  onConfirm,
}: NegotiateMaintenanceChargeDialogProps) {
  const chargeNum = Number(customerChargeThb);
  const canSubmit = Number.isFinite(chargeNum) && chargeNum > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-md">
        <DialogHeader className="space-y-1 border-b border-border px-6 py-5 text-left">
          <DialogTitle className="text-lg">
            {isUpdate ? "Update proposal" : "Negotiate with customer"}
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed">
            The customer receives a notification with the proposed amount and must confirm
            before you can issue the tax invoice.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 px-6 py-5">
          <div
            className={cn(
              "flex gap-3 rounded-lg border border-border bg-muted/40 px-3 py-3 text-xs leading-relaxed text-muted-foreground",
            )}
          >
            <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <p>
              For admin-only billing without customer payment, create the request from{" "}
              <span className="font-medium text-foreground">New request</span> with billing
              options instead.
            </p>
          </div>

          <fieldset className="space-y-4" disabled={busy}>
            <legend className="sr-only">Proposed charge</legend>
            <ThbAmountField
              id="mt-negotiate-charge-thb"
              label="Customer charge"
              hint="Amount you are asking the customer to confirm."
              value={customerChargeThb}
              onChange={onCustomerChargeThbChange}
              placeholder="1500"
              disabled={busy}
            />
            <ThbAmountField
              id="mt-negotiate-total-thb"
              label="Total job cost"
              hint="Full repair cost when management pays the difference (shown on invoice PDF)."
              value={totalJobThb}
              onChange={onTotalJobThbChange}
              placeholder="Same as charge"
              optional
              disabled={busy}
            />
          </fieldset>
        </div>

        <DialogFooter className="flex-col-reverse gap-2 border-t border-border bg-muted/30 px-6 py-4 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => onOpenChange(false)}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={busy || !canSubmit}
            onClick={onConfirm}
            className="w-full sm:w-auto"
          >
            {busy ? "Sending…" : isUpdate ? "Send updated proposal" : "Send to customer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
