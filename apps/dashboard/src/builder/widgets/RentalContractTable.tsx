import { useMemo, useState } from "react";
import type { RentalContractStatus, RentalContractTableData } from "../mock/mockData";
import { WidgetLabel } from "./WidgetLabel";

// Rental contracts have no backend status field — this mirrors the real
// client-derived lifecycle (rentalService's rental-contract-lifecycle.ts):
// Upcoming -> Active -> Expiring Soon -> Expired, based on start/end dates.
const STATUS_COLOR: Record<RentalContractStatus, string> = {
  Upcoming: "#6366f1",
  Active: "#0ca30c",
  "Expiring Soon": "#fab219",
  Expired: "#78716c",
};

const ALL_STATUSES: RentalContractStatus[] = ["Expiring Soon", "Upcoming", "Active", "Expired"];

function formatTHB(value: number): string {
  return `฿${value.toLocaleString()}`;
}

export default function RentalContractTable({ label, data }: { label: string; data: RentalContractTableData }) {
  const [statusFilter, setStatusFilter] = useState<"all" | RentalContractStatus>("all");

  const contracts = data.contracts ?? [];
  const statusesPresent = useMemo(
    () => ALL_STATUSES.filter((s) => contracts.some((row) => row.status === s)),
    [contracts],
  );
  const filteredContracts = statusFilter === "all" ? contracts : contracts.filter((row) => row.status === statusFilter);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2">
        <WidgetLabel>{label}</WidgetLabel>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "all" | RentalContractStatus)}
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
              {["Contract #", "Customer", "Unit", "Period", "Rent", "Status"].map((col) => (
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
            {filteredContracts.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-1.5 py-4 text-center text-muted-foreground">
                  No rental contracts match this filter.
                </td>
              </tr>
            ) : (
              filteredContracts.map((row) => (
                <tr key={row.code}>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap font-medium text-foreground">
                    {row.code}
                  </td>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap">{row.customer}</td>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap">{row.unit}</td>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap">
                    {row.start} – {row.end}
                  </td>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap">
                    <div className="font-medium text-foreground">{formatTHB(row.rent)}</div>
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
