import { Link } from "react-router-dom";
import { cn } from "@repo/ui";
import type { CustomerTaxInvoiceListItem } from "@customer-app/shared/services/customer-invoice.service";
import type { InvoiceListLabelContext } from "../lib/invoice-list-labels";

type CustomerInvoiceListItemPrimaryProps = {
  row: CustomerTaxInvoiceListItem;
  labels: InvoiceListLabelContext;
  detailHref: string;
  className?: string;
};

export function CustomerInvoiceListItemPrimary({
  row,
  labels,
  detailHref,
  className,
}: CustomerInvoiceListItemPrimaryProps) {
  return (
    <div className={cn("min-w-0 flex-1", className)}>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {labels.categoryLabel}
      </p>
      <Link
        to={detailHref}
        className="mt-1 block font-semibold text-foreground underline-offset-2 hover:underline"
      >
        {labels.title}
      </Link>
      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span>
          {row.documentDate
            ? new Date(row.documentDate).toLocaleDateString(undefined, {
                year: "numeric",
                month: "short",
                day: "numeric",
              })
            : "—"}
        </span>
        {labels.subtitle ? <span>{labels.subtitle}</span> : null}
        {labels.documentRef ? (
          <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground/80">
            Doc {labels.documentRef}
          </span>
        ) : null}
      </div>
    </div>
  );
}
