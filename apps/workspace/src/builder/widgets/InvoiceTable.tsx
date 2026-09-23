import { useMemo, useState } from "react";
import type { InvoiceStatus, InvoiceTableData } from "../mock/mockData";
import { WidgetLabel } from "./WidgetLabel";

// Same simplified status set (and colors) as InvoiceStatusDonut, so the two
// widgets read as one consistent taxonomy on the same dashboard.
const STATUS_COLOR: Record<InvoiceStatus, string> = {
  Paid: "#0ca30c",
  "Due Soon": "#fab219",
  Pending: "#6366f1",
  Overdue: "#d03b3b",
};

const ALL_STATUSES: InvoiceStatus[] = ["Overdue", "Due Soon", "Pending", "Paid"];

const compactTHB = new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 2 });

function formatTHB(value: number): string {
  return `฿${compactTHB.format(value)}`;
}

export default function InvoiceTable({ label, data }: { label: string; data: InvoiceTableData }) {
  const [statusFilter, setStatusFilter] = useState<"all" | InvoiceStatus>("all");

  const invoices = data.invoices ?? [];
  const statusesPresent = useMemo(
    () => ALL_STATUSES.filter((s) => invoices.some((row) => row.status === s)),
    [invoices],
  );
  const filteredInvoices = statusFilter === "all" ? invoices : invoices.filter((row) => row.status === statusFilter);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2">
        <WidgetLabel>{label}</WidgetLabel>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "all" | InvoiceStatus)}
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
              {["Invoice #", "Customer", "Amount", "Due", "Status"].map((col) => (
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
            {filteredInvoices.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-1.5 py-4 text-center text-muted-foreground">
                  No invoices match this filter.
                </td>
              </tr>
            ) : (
              filteredInvoices.map((row) => (
                <tr key={row.code}>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap">
                    <div className="font-medium text-foreground">{row.code}</div>
                    <div className="text-[10px] text-muted-foreground">Issued {row.issued}</div>
                  </td>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap">{row.customer}</td>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap font-medium text-foreground">
                    {formatTHB(row.amount)}
                  </td>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap">{row.due}</td>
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
