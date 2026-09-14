import { useMemo, useState } from "react";
import type { ServiceOfferStatus, ServiceOfferTableData } from "../mock/mockData";
import { WidgetLabel } from "./WidgetLabel";

// Mirrors the real SvoServiceStatus enum (service-offer's svo-api.types.ts:55).
const STATUS_COLOR: Record<ServiceOfferStatus, string> = {
  Active: "#0ca30c",
  Inactive: "#78716c",
};

const ALL_STATUSES: ServiceOfferStatus[] = ["Active", "Inactive"];

function formatTHB(value: number): string {
  return `฿${value.toLocaleString()}`;
}

export default function ServiceOfferTable({ label, data }: { label: string; data: ServiceOfferTableData }) {
  const [statusFilter, setStatusFilter] = useState<"all" | ServiceOfferStatus>("all");

  const offers = data.offers ?? [];
  const statusesPresent = useMemo(() => ALL_STATUSES.filter((s) => offers.some((row) => row.status === s)), [offers]);
  const filteredOffers = statusFilter === "all" ? offers : offers.filter((row) => row.status === statusFilter);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2">
        <WidgetLabel>{label}</WidgetLabel>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "all" | ServiceOfferStatus)}
          className="h-6 shrink-0 cursor-pointer rounded-md border border-border bg-card px-1 text-[10px] text-foreground"
          aria-label="Filter by status"
        >
          <option value="all">All statuses</option>
          {statusesPresent.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full border-collapse text-[11px]">
          <thead>
            <tr>
              {["Service", "Code", "Price", "Status"].map((col) => (
                <th
                  key={col}
                  className="border-b border-border px-1.5 py-1 text-left whitespace-nowrap text-muted-foreground"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredOffers.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-1.5 py-4 text-center text-muted-foreground">
                  No service offers match this filter.
                </td>
              </tr>
            ) : (
              filteredOffers.map((row) => (
                <tr key={row.code}>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap font-medium text-foreground">
                    {row.name}
                  </td>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap text-muted-foreground">
                    {row.code}
                  </td>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap">
                    <div className="text-foreground">{formatTHB(row.price)}</div>
                    <div className="text-[10px] text-muted-foreground">{row.billingCycle}</div>
                  </td>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap">
                    <span
                      className="rounded-full px-1.5 py-0.5 text-[10px] font-medium"
                      style={{ background: `${STATUS_COLOR[row.status]}22`, color: STATUS_COLOR[row.status] }}
                    >
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
