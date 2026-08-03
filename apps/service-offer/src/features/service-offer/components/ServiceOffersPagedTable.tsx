import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Skeleton,
  TableSkeletonRows,
} from "@repo/ui";
import { MoreHorizontal } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@service-offer/lib/cn";
import type { SvoServiceOffer } from "@service-offer/shared/types/svo-api.types";
import { SVO_BILLING_CYCLE_LABEL } from "@service-offer/shared/lib/svo-billing-labels";
import { SvoPaginationBar } from "./SvoPaginationBar";

function shouldIgnoreRowClickTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    Boolean(
      target.closest(
        "a, button, input, select, textarea, [role='button'], [role='menuitem']",
      ),
    )
  );
}

const PAYMENT_LABEL: Record<string, string> = {
  FULL: "Full Payment",
  SPLIT_70_30: "70 / 30",
  SPLIT_50_50: "50 / 50",
  CUSTOM: "Custom",
};

const COLUMN_COUNT = 9;

function formatThb(n: number): string {
  try {
    return new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 }).format(n);
  } catch {
    return String(n);
  }
}

function formatWhen(iso: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

type Props = {
  rows: SvoServiceOffer[];
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (p: number) => void;
  onPageSizeChange: (size: number) => void;
  isLoading?: boolean;
  empty: ReactNode;
  onView: (s: SvoServiceOffer) => void;
  onEdit: (s: SvoServiceOffer) => void;
  onViewDocuments: (s: SvoServiceOffer) => void;
  onDelete: (s: SvoServiceOffer) => void;
};

export function ServiceOffersPagedTable({
  rows,
  pageNumber,
  pageSize,
  totalPages,
  totalCount,
  onPageChange,
  onPageSizeChange,
  isLoading,
  empty,
  onView,
  onEdit,
  onViewDocuments,
  onDelete,
}: Props) {
  if (!isLoading && rows.length === 0) {
    return <>{empty}</>;
  }

  return (
    <div className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse text-left text-sm">
          <thead className="border-b border-stone-200 bg-stone-50/80">
            <tr>
              <th className="px-4 py-3 font-semibold text-stone-700">Code</th>
              <th className="px-4 py-3 font-semibold text-stone-700">Service</th>
              <th className="px-4 py-3 font-semibold text-stone-700">Price</th>
              <th className="px-4 py-3 font-semibold text-stone-700">Billing</th>
              <th className="px-4 py-3 font-semibold text-stone-700">Payment</th>
              <th className="px-4 py-3 font-semibold text-stone-700">Unit</th>
              <th className="px-4 py-3 font-semibold text-stone-700">Status</th>
              <th className="px-4 py-3 font-semibold text-stone-700">Updated</th>
              <th className="w-px px-4 py-3 font-semibold text-stone-700">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody
            className={cn(isLoading && rows.length > 0 && "opacity-60")}
            aria-busy={isLoading || undefined}
          >
            {isLoading && rows.length === 0 ? (
              <TableSkeletonRows
                columnCount={COLUMN_COUNT}
                rowCount={Math.min(Math.max(pageSize, 5), 10)}
                renderCell={(col) => {
                  if (col === 1) {
                    return (
                      <div className="space-y-1.5">
                        <Skeleton className="h-4 w-40" />
                        <Skeleton className="h-3 w-56" />
                      </div>
                    );
                  }
                  if (col === 4 || col === 6) {
                    return <Skeleton className="h-5 w-20 rounded-full" />;
                  }
                  if (col === 8) {
                    return <Skeleton className="ml-auto h-8 w-8 rounded-md" />;
                  }
                  return undefined;
                }}
              />
            ) : (
              rows.map((s) => {
                const active = s.status === "ACTIVE";
                return (
                  <tr
                    key={s.id}
                    aria-label={`Open service ${s.serviceName}`}
                    className="cursor-pointer border-b border-stone-100 transition-colors hover:bg-stone-100"
                    onClick={(e) => {
                      if (shouldIgnoreRowClickTarget(e.target)) return;
                      onView(s);
                    }}
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted-foreground">
                      {s.serviceCode}
                    </td>
                    <td className="max-w-[min(28rem,40vw)] px-4 py-3">
                      <div className="font-medium text-foreground">{s.serviceName}</div>
                      {s.description?.trim() ? (
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                          {s.description}
                        </p>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums">
                      ฿{formatThb(s.standardPriceThb)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      THB · {SVO_BILLING_CYCLE_LABEL[s.billingCycle] ?? s.billingCycle}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="inline-flex rounded-full border border-border bg-muted/50 px-2 py-0.5 text-xs font-medium">
                        {PAYMENT_LABEL[s.paymentStructure] ?? s.paymentStructure}
                      </span>
                    </td>
                    <td className="max-w-[8rem] truncate px-4 py-3 text-muted-foreground">
                      {s.unitOfMeasurement}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={cn(
                          "inline-flex rounded-full px-2 py-0.5 text-xs font-semibold uppercase",
                          active
                            ? "bg-emerald-500/15 text-emerald-800"
                            : "bg-stone-200 text-stone-700",
                        )}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                      {formatWhen(s.updatedAt)}
                    </td>
                    <td className="whitespace-nowrap px-2 py-2 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-8 border-sky-500/50 px-2 text-xs text-sky-700 hover:bg-sky-50 hover:text-sky-800"
                          onClick={() => onViewDocuments(s)}
                        >
                          View documents
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="size-8"
                              aria-label="Actions"
                            >
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem onSelect={() => onView(s)}>View details</DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => onEdit(s)}>Edit</DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => onViewDocuments(s)}>
                              View documents
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onSelect={() => onDelete(s)}
                            >
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <SvoPaginationBar
        pageNumber={pageNumber}
        pageSize={pageSize}
        totalPages={totalPages}
        totalCount={totalCount}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        isLoading={isLoading}
      />
    </div>
  );
}
