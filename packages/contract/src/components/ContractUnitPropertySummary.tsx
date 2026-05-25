import { cn } from "@repo/ui";
import { Building2, ExternalLink, Loader2 } from "lucide-react";

const thbFormat = new Intl.NumberFormat("en-TH", {
  style: "currency",
  currency: "THB",
  maximumFractionDigits: 2,
});

export type ContractUnitPropertySummaryData = {
  id: number;
  name?: string | null;
  code?: string | null;
  pricePerMonth?: number | null;
  floorDisplayName?: string | null;
  status?: string | null;
};

export type ContractUnitPropertySummaryProps = {
  unit?: ContractUnitPropertySummaryData | null;
  loading?: boolean;
  error?: boolean;
  unitDetailHref?: string | null;
  className?: string;
};

function formatStatusLabel(raw: string | null | undefined): string | null {
  const t = raw?.trim();
  if (!t) return null;
  return t
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatPricePerMonth(value: number | null | undefined): string {
  if (value == null) return "—";
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return "—";
  return `${thbFormat.format(n)} / month`;
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-0.5 truncate text-sm font-medium text-foreground" title={value}>
        {value}
      </dd>
    </div>
  );
}

export function ContractUnitPropertySummary({
  unit,
  loading = false,
  error = false,
  unitDetailHref,
  className,
}: ContractUnitPropertySummaryProps) {
  if (loading) {
    return (
      <div
        className={cn(
          "flex items-center gap-2 rounded-xl border border-border bg-muted/20 px-4 py-3 text-sm text-muted-foreground",
          className,
        )}
        aria-busy="true"
      >
        <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden />
        Loading unit details…
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={cn(
          "rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive",
          className,
        )}
        role="alert"
      >
        Could not load unit details. Try selecting the unit again.
      </div>
    );
  }

  if (!unit) {
    return null;
  }

  const name = unit.name?.trim() || "—";
  const code = unit.code?.trim() || "—";
  const listPrice = formatPricePerMonth(unit.pricePerMonth);
  const floor = unit.floorDisplayName?.trim();
  const statusLabel = formatStatusLabel(unit.status);

  return (
    <section
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-card shadow-sm",
        className,
      )}
      aria-label="Selected unit details"
    >
      <div className="flex items-start justify-between gap-3 border-b border-border bg-muted/30 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <Building2 className="size-4 shrink-0 text-primary" aria-hidden />
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Selected unit
            </p>
            <p className="truncate text-sm font-semibold text-foreground" title={name}>
              {name !== "—" ? name : code !== "—" ? code : `Unit #${unit.id}`}
            </p>
          </div>
        </div>
        {statusLabel ? (
          <span className="shrink-0 rounded-full bg-background px-2.5 py-0.5 text-xs font-medium text-foreground ring-1 ring-border">
            {statusLabel}
          </span>
        ) : null}
      </div>

      <dl className="grid gap-3 px-4 py-3 sm:grid-cols-2 lg:grid-cols-3">
        <DetailRow label="Unit name" value={name} />
        <DetailRow label="Unit code" value={code} />
        <DetailRow label="List price" value={listPrice} />
        {floor ? <DetailRow label="Floor" value={floor} /> : null}
      </dl>

      {unitDetailHref ? (
        <div className="border-t border-border bg-muted/20 px-4 py-2.5">
          <a
            href={unitDetailHref}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary/90 hover:underline"
          >
            View unit in property management
            <ExternalLink className="size-3.5" aria-hidden />
          </a>
        </div>
      ) : null}
    </section>
  );
}
