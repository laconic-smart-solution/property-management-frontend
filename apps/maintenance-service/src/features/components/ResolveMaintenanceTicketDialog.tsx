import { useEffect, useState } from "react";
import {
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  cn,
} from "@repo/ui";
import { ArrowRight, Building2, CheckCircle2 } from "lucide-react";
import {
  prtyUnitStatusBadgeClass,
  prtyUnitStatusLabel,
} from "../../lib/maintenance-unit-display";

export type ResolveMaintenanceTicketDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  busy?: boolean;
  entityType: string;
  entityId: string;
  entityLabel: string;
  unitStatusBeforeMaintenance?: string | null;
  linkedUnitCurrentStatus?: string | null;
  onConfirm: () => void;
};

export function ResolveMaintenanceTicketDialog({
  open,
  onOpenChange,
  busy = false,
  entityType,
  entityId,
  entityLabel,
  unitStatusBeforeMaintenance,
  linkedUnitCurrentStatus,
  onConfirm,
}: ResolveMaintenanceTicketDialogProps) {
  const isUnit = entityType === "UNIT" && entityId.trim() !== "";
  const currentStatus = linkedUnitCurrentStatus ?? "MAINTENANCE";
  const restoreStatus =
    unitStatusBeforeMaintenance?.trim() || "AVAILABLE";
  const [confirmUnitRestore, setConfirmUnitRestore] = useState(false);

  useEffect(() => {
    if (open) {
      setConfirmUnitRestore(false);
    }
  }, [open]);

  const canSubmit = !isUnit || confirmUnitRestore;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="space-y-1 border-b border-border px-6 py-5 text-left">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <CheckCircle2 className="size-5 shrink-0 text-emerald-600" aria-hidden />
            Mark as resolved?
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed">
            This closes the maintenance request. The ticket stays in the inbox for
            reference but no further status changes will be available.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 px-6 py-5">
          {isUnit ? (
            <div className="overflow-hidden rounded-xl border border-border bg-muted/20 shadow-sm">
              <div className="flex items-center gap-2 border-b border-border bg-muted/40 px-4 py-3">
                <Building2 className="size-4 shrink-0 text-primary" aria-hidden />
                <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
                  Unit status
                </p>
              </div>
              <div className="space-y-4 px-4 py-4">
                <p className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">{entityLabel}</span>
                  {unitStatusBeforeMaintenance ? (
                    <>
                      {" "}
                      was <span className="font-medium">{prtyUnitStatusLabel(unitStatusBeforeMaintenance)}</span>{" "}
                      before work started.
                    </>
                  ) : (
                    " is linked to this request."
                  )}
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-card px-3 py-4">
                  <div className="flex flex-col items-center gap-1.5">
                    <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                      Now
                    </span>
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1",
                        prtyUnitStatusBadgeClass(currentStatus),
                      )}
                    >
                      {prtyUnitStatusLabel(currentStatus)}
                    </span>
                  </div>
                  <ArrowRight
                    className="size-5 shrink-0 text-muted-foreground"
                    aria-hidden
                  />
                  <div className="flex flex-col items-center gap-1.5">
                    <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                      After resolve
                    </span>
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1",
                        prtyUnitStatusBadgeClass(restoreStatus),
                      )}
                    >
                      {prtyUnitStatusLabel(restoreStatus)}
                    </span>
                  </div>
                </div>

                <label
                  htmlFor="mt-confirm-unit-restore"
                  className={cn(
                    "flex cursor-pointer gap-3 rounded-lg border px-3 py-3 text-sm leading-relaxed transition-colors",
                    confirmUnitRestore
                      ? "border-primary/40 bg-primary/5"
                      : "border-border bg-card hover:bg-muted/30",
                  )}
                >
                  <Checkbox
                    id="mt-confirm-unit-restore"
                    checked={confirmUnitRestore}
                    onCheckedChange={(v) => setConfirmUnitRestore(v === true)}
                    disabled={busy}
                    className="mt-0.5"
                  />
                  <span>
                    I confirm the unit should return to{" "}
                    <span className="font-semibold text-foreground">
                      {prtyUnitStatusLabel(restoreStatus)}
                    </span>{" "}
                    and is ready for normal use again.
                  </span>
                </label>

                {!unitStatusBeforeMaintenance ? (
                  <p className="text-xs text-muted-foreground">
                    No earlier status was recorded for this ticket; the system will
                    restore to Available if the unit is still in Maintenance.
                  </p>
                ) : null}
              </div>
            </div>
          ) : (
            <p className="rounded-lg border border-border bg-muted/20 px-4 py-3 text-sm text-muted-foreground">
              This request is for <span className="font-medium text-foreground">{entityLabel}</span>.
              Only unit-level requests update property unit status automatically.
            </p>
          )}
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
            {busy ? "Closing…" : "Mark resolved"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
