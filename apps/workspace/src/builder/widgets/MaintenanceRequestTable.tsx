import { useMemo, useState } from "react";
import type { MaintenancePriority, MaintenanceStatus, MaintenanceTableData } from "../mock/mockData";
import { WidgetLabel } from "./WidgetLabel";

const STATUS_COLOR: Record<MaintenanceStatus, string> = {
  Overdue: "#d03b3b",
  Open: "#fab219",
  "In Progress": "#6366f1",
  Completed: "#0ca30c",
};

const PRIORITY_COLOR: Record<MaintenancePriority, string> = {
  High: "#d03b3b",
  Medium: "#fab219",
  Low: "#78716c",
};

const ALL_STATUSES: MaintenanceStatus[] = ["Overdue", "Open", "In Progress", "Completed"];

export default function MaintenanceRequestTable({ label, data }: { label: string; data: MaintenanceTableData }) {
  const [statusFilter, setStatusFilter] = useState<"all" | MaintenanceStatus>("all");

  const requests = data.requests ?? [];
  const statusesPresent = useMemo(
    () => ALL_STATUSES.filter((s) => requests.some((row) => row.status === s)),
    [requests],
  );
  const filteredRequests = statusFilter === "all" ? requests : requests.filter((row) => row.status === statusFilter);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2">
        <WidgetLabel>{label}</WidgetLabel>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "all" | MaintenanceStatus)}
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
              {["Request #", "Unit", "Issue", "Priority", "Status"].map((col) => (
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
            {filteredRequests.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-1.5 py-4 text-center text-muted-foreground">
                  No requests match this filter.
                </td>
              </tr>
            ) : (
              filteredRequests.map((row) => (
                <tr key={row.code}>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap font-medium text-foreground">
                    {row.code}
                  </td>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap">{row.unit}</td>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap">{row.issue}</td>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap">
                    <span className="font-medium" style={{ color: PRIORITY_COLOR[row.priority] }}>
                      {row.priority}
                    </span>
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
