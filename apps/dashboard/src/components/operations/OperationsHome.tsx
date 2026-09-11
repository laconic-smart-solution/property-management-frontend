import { useMemo, useState, type ReactNode } from "react";
import { BarChart3, CalendarDays, FileStack, FileText } from "lucide-react";
import { Button, cn } from "@repo/ui";
import { DASHBOARD_TILE_CLASS } from "@dashboard/components/bento/bento-shared";
import { OperationsHero } from "@dashboard/components/operations/OperationsHero";
import {
  OPERATIONS_HOME_MOCK,
  type OperationsBookingTab,
  type OperationsInvoiceTab,
} from "@dashboard/shared/lib/dashboard-operations-home.mock";
import { statusRoleCssVar, statusRoleForLabel } from "@dashboard/shared/lib/dashboard-status-color";

const BOOKING_TABS: { id: OperationsBookingTab; label: string }[] = [
  { id: "upcoming", label: "Upcoming" },
  { id: "in-progress", label: "In progress" },
  { id: "completed", label: "Completed" },
];

const INVOICE_TABS: { id: OperationsInvoiceTab; label: string }[] = [
  { id: "overdue", label: "Overdue" },
  { id: "unpaid", label: "Unpaid" },
  { id: "paid", label: "Paid" },
];

function SectionHeader({
  icon,
  title,
  trailing,
}: {
  icon: ReactNode;
  title: string;
  trailing?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-stone-900">
        <span className="flex size-8 items-center justify-center rounded-lg bg-stone-100 text-stone-600">
          {icon}
        </span>
        <h2 className="text-sm font-semibold">{title}</h2>
      </div>
      {trailing}
    </div>
  );
}

function OperationsTable({
  columns,
  children,
}: {
  columns: string[];
  children: ReactNode;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-md border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-stone-200 text-[11px] font-medium tracking-wide text-stone-400 uppercase">
            {columns.map((column) => (
              <th key={column} className="px-1 py-2 font-medium first:pl-0 last:pr-0 last:text-right">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

function MiniBarChart({ values }: { values: number[] }) {
  const max = Math.max(...values, 1);
  return (
    <div className="flex h-28 items-end gap-1.5" aria-hidden>
      {values.map((value, index) => (
        <div
          key={index}
          className="min-h-1 flex-1 rounded-t bg-stone-300"
          style={{ height: `${Math.round((value / max) * 100)}%` }}
        />
      ))}
    </div>
  );
}

export function OperationsHome() {
  const mock = OPERATIONS_HOME_MOCK;
  const [bookingTab, setBookingTab] = useState<OperationsBookingTab>("upcoming");
  const [invoiceTab, setInvoiceTab] = useState<OperationsInvoiceTab>("overdue");

  const bookingRows = useMemo(
    () => mock.bookings.filter((row) => row.tab === bookingTab),
    [bookingTab, mock.bookings],
  );
  const invoiceRows = useMemo(
    () => mock.invoices.filter((row) => row.tab === invoiceTab),
    [invoiceTab, mock.invoices],
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <p className="text-sm text-stone-500">Quick actions:</p>
        <div className="flex flex-wrap gap-2">
          {mock.quickActions.map((action) => (
            <Button
              key={action.id}
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
            >
              {action.label}
            </Button>
          ))}
        </div>
      </div>

      <OperationsHero />

      <div className="flex flex-col gap-2 overflow-x-auto py-1 sm:flex-row sm:flex-wrap sm:gap-x-8">
        {mock.alerts.map((alert) => (
          <p key={alert.id} className="shrink-0 text-sm font-semibold text-stone-800">
            {alert.text}
          </p>
        ))}
      </div>

      <section className={`${DASHBOARD_TILE_CLASS} space-y-4 p-5`}>
        <SectionHeader
          icon={<CalendarDays className="size-4" aria-hidden />}
          title="Bookings"
          trailing={
            <div className="flex gap-1">
              {BOOKING_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setBookingTab(tab.id)}
                  className={cn(
                    "rounded-none border-b-2 px-2.5 py-1 text-sm transition-colors",
                    bookingTab === tab.id
                      ? "border-primary font-medium text-primary"
                      : "border-transparent text-stone-400 hover:text-stone-600",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          }
        />
        <OperationsTable columns={["Guest", "Check-in", "Check-out", "Status"]}>
          {bookingRows.map((row) => {
            const role = statusRoleForLabel(row.status);
            return (
              <tr key={row.id} className="border-b border-stone-100 last:border-0">
                <td className="py-2.5 pr-3 font-medium text-stone-800">{row.guest}</td>
                <td className="py-2.5 pr-3 text-stone-500">{row.checkIn}</td>
                <td className="py-2.5 pr-3 text-stone-500">{row.checkOut}</td>
                <td
                  className="py-2.5 text-right font-medium"
                  style={{ color: statusRoleCssVar(role) }}
                >
                  {row.status}
                </td>
              </tr>
            );
          })}
        </OperationsTable>
      </section>

      <section className={`${DASHBOARD_TILE_CLASS} space-y-4 p-5`}>
        <SectionHeader
          icon={<FileText className="size-4" aria-hidden />}
          title="Invoices & billing"
          trailing={
            <div className="flex gap-1">
              {INVOICE_TABS.map((tab) => {
                const isActive = invoiceTab === tab.id;
                const isOverdue = tab.id === "overdue";
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setInvoiceTab(tab.id)}
                    className={cn(
                      "px-2.5 py-1 text-sm transition-colors",
                      isOverdue && isActive
                        ? "rounded-full bg-(--status-critical)/15 font-medium text-status-critical"
                        : isActive
                          ? "rounded-none border-b-2 border-primary font-medium text-primary"
                          : "rounded-none border-b-2 border-transparent text-stone-400 hover:text-stone-600",
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          }
        />
        <OperationsTable columns={["Invoice", "Linked to", "Amount", "Due"]}>
          {invoiceRows.map((row) => {
            const dueRole = statusRoleForLabel(row.due === "Today" ? "overdue" : row.due);
            return (
              <tr key={row.id} className="border-b border-stone-100 last:border-0">
                <td className="py-2.5 pr-3 font-medium tabular-nums text-stone-800">{row.number}</td>
                <td className="py-2.5 pr-3 text-stone-500">{row.linkedTo}</td>
                <td className="py-2.5 pr-3 tabular-nums text-stone-800">{row.amount}</td>
                <td
                  className="py-2.5 text-right font-medium"
                  style={{ color: dueRole === "neutral" ? undefined : statusRoleCssVar(dueRole) }}
                >
                  {row.due}
                </td>
              </tr>
            );
          })}
        </OperationsTable>
      </section>

      <section className={`${DASHBOARD_TILE_CLASS} px-5 py-4`}>
        <SectionHeader
          icon={<FileStack className="size-4" aria-hidden />}
          title="Contracts & agreements"
          trailing={
            <p className="text-sm text-stone-500">
              {mock.contracts.rentalCount} rental - {mock.contracts.serviceCount} service -{" "}
              {mock.contracts.expiringSoonCount} expiring soon
            </p>
          }
        />
      </section>

      <section className={`${DASHBOARD_TILE_CLASS} space-y-4 p-5`}>
        <SectionHeader icon={<BarChart3 className="size-4" aria-hidden />} title="Analytics" />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {mock.analytics.map((series) => (
            <div key={series.id} className="space-y-3">
              <p className="text-sm font-medium text-stone-700">{series.label}</p>
              <MiniBarChart values={series.values} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
