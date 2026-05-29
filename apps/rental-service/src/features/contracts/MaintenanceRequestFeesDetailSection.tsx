import type { RentalContractMaintenanceRequestFeeDto } from "@repo/rental-contract";
import { Button, cn } from "@repo/ui";
import { Pencil, Plus, Wrench } from "lucide-react";

function formatPercent(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return `${value}%`;
}

function feeTypeDisplayName(row: RentalContractMaintenanceRequestFeeDto): string {
  const name = (row.feeTypeName ?? "").trim();
  if (name) return name;
  if (row.feeTypeId != null) return `Type #${row.feeTypeId}`;
  return "Maintenance type";
}

type Props = {
  fees: RentalContractMaintenanceRequestFeeDto[];
  canEdit?: boolean;
  onAdd?: () => void;
  onEdit?: (index: number) => void;
};

export function MaintenanceRequestFeesDetailSection({
  fees,
  canEdit = false,
  onAdd,
  onEdit,
}: Props) {
  return (
    <section className="rounded-lg border border-border bg-background p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="text-sm font-semibold text-foreground">Maintenance request fees</h3>
          <p className="text-xs leading-snug text-muted-foreground">
            How maintenance costs split between customer and owner for each request type (must total
            100% per row).
          </p>
        </div>
        {canEdit && onAdd ? (
          <Button type="button" size="sm" className="shrink-0 gap-1.5" onClick={onAdd}>
            <Plus className="size-4" aria-hidden />
            Add fee
          </Button>
        ) : null}
      </div>

      <div className="mt-4">
        {fees.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-muted/25 px-4 py-10 text-center">
            <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-muted">
              <Wrench className="size-5 text-muted-foreground" aria-hidden />
            </div>
            <p className="mt-3 text-sm font-medium text-foreground">No maintenance fee rows</p>
            <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
              Add a fee rule for each maintenance category billed on this contract (e.g. plumbing,
              HVAC).
            </p>
            {canEdit && onAdd ? (
              <Button type="button" variant="secondary" size="sm" className="mt-4 gap-1.5" onClick={onAdd}>
                <Plus className="size-4" aria-hidden />
                Add maintenance fee
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {fees.map((row, index) => {
              const customer = Number(row.customerFeePercentage ?? 0);
              const owner = Number(row.ownerFeePercentage ?? 0);
              const customerPct = Number.isFinite(customer) ? customer : 0;
              const ownerPct = Number.isFinite(owner) ? owner : 0;
              const total = customerPct + ownerPct;
              const validTotal = Math.abs(total - 100) <= 0.0001;
              const typeName = feeTypeDisplayName(row);

              return (
                <article
                  key={`${row.id ?? "row"}-${row.feeTypeId ?? index}-${index}`}
                  className="rounded-xl border border-border/80 bg-card p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <div
                        className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-semibold text-primary"
                        aria-hidden
                      >
                        {typeName.slice(0, 1).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-base font-semibold text-foreground">{typeName}</p>
                        <p className="text-xs text-muted-foreground">Maintenance fee split rule</p>
                      </div>
                    </div>
                    {canEdit && onEdit ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8 shrink-0"
                        aria-label={`Edit ${typeName}`}
                        onClick={() => onEdit(index)}
                      >
                        <Pencil className="size-4" />
                      </Button>
                    ) : null}
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div className="rounded-md border border-border/70 bg-muted/20 px-3 py-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Customer
                      </p>
                      <p className="mt-1 text-lg font-bold tabular-nums text-primary">
                        {formatPercent(customerPct)}
                      </p>
                    </div>
                    <div className="rounded-md border border-border/70 bg-muted/20 px-3 py-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Owner
                      </p>
                      <p className="mt-1 text-lg font-bold tabular-nums text-violet-600">
                        {formatPercent(ownerPct)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      <span>Cost split</span>
                      <span className="tabular-nums">
                        {formatPercent(customerPct)} / {formatPercent(ownerPct)}
                      </span>
                    </div>
                    <div
                      className="h-2.5 w-full overflow-hidden rounded-full bg-muted"
                      role="img"
                      aria-label={`Customer ${formatPercent(customerPct)}, owner ${formatPercent(ownerPct)}`}
                    >
                      <div className="flex h-full w-full">
                        <div
                          className="h-full bg-primary transition-[width]"
                          style={{ width: `${Math.max(0, Math.min(100, customerPct))}%` }}
                        />
                        <div
                          className="h-full bg-violet-500 transition-[width]"
                          style={{ width: `${Math.max(0, Math.min(100, ownerPct))}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-end justify-between border-t border-border/70 pt-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Total
                    </p>
                    <p
                      className={cn(
                        "text-2xl font-bold tabular-nums",
                        validTotal ? "text-foreground" : "text-destructive",
                      )}
                    >
                      {Number.isFinite(total) ? `${total}%` : "—"}
                    </p>
                  </div>
                  {!validTotal ? (
                    <p className="mt-2 text-xs text-destructive">Customer + owner must equal 100%.</p>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
