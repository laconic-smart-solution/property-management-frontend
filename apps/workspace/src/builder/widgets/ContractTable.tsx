import { useMemo, useState } from "react";
import type { ContractStatus, ContractTableData } from "../mock/mockData";
import { WidgetLabel } from "./WidgetLabel";

const STATUS_COLOR: Record<ContractStatus, string> = {
  Active: "#0ca30c",
  "Pending Signature": "#6366f1",
  "Expiring Soon": "#fab219",
  Expired: "#78716c",
  Cancelled: "#d03b3b",
};

const ALL_STATUSES: ContractStatus[] = ["Expiring Soon", "Pending Signature", "Active", "Expired", "Cancelled"];

export default function ContractTable({ label, data }: { label: string; data: ContractTableData }) {
  const [statusFilter, setStatusFilter] = useState<"all" | ContractStatus>("all");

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
          onChange={(e) => setStatusFilter(e.target.value as "all" | ContractStatus)}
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
              {["Contract #", "Customer", "Type", "Period", "Status"].map((col) => (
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
                <td colSpan={5} className="px-1.5 py-4 text-center text-muted-foreground">
                  No contracts match this filter.
                </td>
              </tr>
            ) : (
              filteredContracts.map((row) => (
                <tr key={row.code}>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap font-medium text-foreground">
                    {row.code}
                  </td>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap">{row.customer}</td>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap text-muted-foreground">
                    {row.type}
                  </td>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap">
                    {row.start} – {row.end}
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
