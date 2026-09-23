import { useMemo, useState } from "react";
import type { BookingTableData, ReservationStatus } from "../mock/mockData";
import { WidgetLabel } from "./WidgetLabel";

// Status colors follow the same good/warning/serious/critical direction as
// the rest of the builder, plus two neutral-ish tones for the two states
// that aren't a "problem" (Checked In = active, Checked Out = done).
const STATUS_COLOR: Record<ReservationStatus, string> = {
  Confirmed: "#0ca30c",
  Pending: "#fab219",
  "Checked In": "#0d9488",
  "Checked Out": "#78716c",
  Cancelled: "#d03b3b",
  "No Show": "#ec835a",
};

const ALL_STATUSES: ReservationStatus[] = ["Confirmed", "Pending", "Checked In", "Checked Out", "Cancelled", "No Show"];

type Tab = "today" | "upcoming";

export default function BookingTable({ label, data }: { label: string; data: BookingTableData }) {
  const [tab, setTab] = useState<Tab>("today");
  const [statusFilter, setStatusFilter] = useState<"all" | ReservationStatus>("all");

  const rows = data[tab] ?? [];
  // Only offer statuses actually present in the active tab, so the filter
  // never lists an option that would just show "no bookings match".
  const statusesInTab = useMemo(() => ALL_STATUSES.filter((s) => rows.some((r) => r.status === s)), [rows]);
  const filteredRows = statusFilter === "all" ? rows : rows.filter((r) => r.status === statusFilter);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <WidgetLabel>{label}</WidgetLabel>
      <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-0.5 rounded-md bg-muted p-0.5">
          {(["today", "upcoming"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTab(t);
                setStatusFilter("all");
              }}
              className={`cursor-pointer rounded px-2 py-0.5 text-[11px] font-medium capitalize ${
                tab === t ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "all" | ReservationStatus)}
          className="h-6 shrink-0 cursor-pointer rounded-md border border-border bg-card px-1 text-[10px] text-foreground"
          aria-label="Filter by status"
        >
          <option value="all">All statuses</option>
          {statusesInTab.map((s) => (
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
              {["Guest", "Unit", "Check-in", "Check-out", "Status"].map((col) => (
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
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-1.5 py-4 text-center text-muted-foreground">
                  No bookings match this filter.
                </td>
              </tr>
            ) : (
              filteredRows.map((row) => (
                <tr key={row.code}>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap">
                    <div className="font-medium text-foreground">{row.guest}</div>
                    <div className="text-[10px] text-muted-foreground">
                      {row.code} · {row.source}
                    </div>
                  </td>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap">{row.unit}</td>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap">{row.checkIn}</td>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap">{row.checkOut}</td>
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
