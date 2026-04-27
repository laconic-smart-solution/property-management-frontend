import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui";
import { MoreVertical } from "lucide-react";
import { cn } from "@service-offer/lib/cn";
import type { SvoServiceOffer } from "@service-offer/shared/types/svo-api.types";

const BILLING_LABEL: Record<string, string> = {
  ONE_TIME: "One-time",
  MONTHLY: "Monthly",
  ANNUAL: "Annual",
};

const PAYMENT_LABEL: Record<string, string> = {
  FULL: "Full Payment",
  SPLIT_70_30: "70-30",
  SPLIT_50_50: "50-50",
  CUSTOM: "Custom Split",
};

function formatThb(n: number): string {
  try {
    return new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 }).format(n);
  } catch {
    return String(n);
  }
}

export function ServiceOfferCard({
  service,
  onView,
  onEdit,
  onDelete,
}: {
  service: SvoServiceOffer;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const active = service.status === "ACTIVE";
  return (
    <div
      className={cn(
        "group relative flex h-full flex-col rounded-xl border border-border bg-card p-4 shadow-sm transition-shadow hover:shadow-md",
        !active && "opacity-90",
      )}
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-xs text-muted-foreground">{service.serviceCode}</p>
          <h2 className="line-clamp-2 text-base font-semibold text-foreground">{service.serviceName}</h2>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-8 shrink-0 opacity-0 transition-opacity group-hover:opacity-100 data-[state=open]:opacity-100"
              aria-label="Service actions"
            >
              <MoreVertical className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem onSelect={onView}>View details</DropdownMenuItem>
            <DropdownMenuItem onSelect={onEdit}>Edit</DropdownMenuItem>
            <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={onDelete}>
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <p className="text-2xl font-semibold tabular-nums text-foreground">฿{formatThb(service.standardPriceThb)}</p>
      <p className="text-xs text-muted-foreground">THB · {BILLING_LABEL[service.billingCycle] ?? service.billingCycle}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <span
          className={cn(
            "inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
            active ? "bg-emerald-100 text-emerald-900" : "bg-stone-200 text-stone-700",
          )}
        >
          {service.status}
        </span>
        <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
          {PAYMENT_LABEL[service.paymentStructure] ?? service.paymentStructure}
        </span>
        <span className="inline-flex max-w-full truncate rounded-full border border-dashed border-border bg-background px-2 py-0.5 text-xs text-muted-foreground">
          {service.unitOfMeasurement}
        </span>
      </div>
      <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">{service.description}</p>
    </div>
  );
}
