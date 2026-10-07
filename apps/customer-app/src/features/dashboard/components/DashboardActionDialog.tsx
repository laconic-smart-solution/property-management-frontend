import { useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Button,
  cn,
} from "@repo/ui";
import { Calendar, ExternalLink, HandCoins, Upload } from "lucide-react";
import type { CustomerBooking } from "@repo/booking-reservation";
import type { TnntLeaseContractDto } from "@customer-app/shared/types/cust-lease-api.types";
import type { CustomerTaxInvoiceListItem } from "@customer-app/shared/services/customer-invoice.service";
import type { CustomerHoldingDepositAgreement } from "@customer-app/shared/types/customer-holding-deposit.types";
import {
  customerStatusLabel,
  formatBookingDateLabel,
  formatSlotsRangeAmPm,
} from "@customer-app/features/booking/lib/customer-booking-display";
import {
  leaseContractStatusLabel,
  leaseFormDataForContract,
  leaseListSubtitle,
  leaseListTitle,
} from "@customer-app/features/leases/lib/lease-contract-view";
import {
  daysUntilHoldEnd,
  formatHoldingDepositDate,
  holdingDepositStatusLabel,
  holdingDepositUnitTitle,
} from "@customer-app/features/holding-deposits/lib/holding-deposit-view";
import { CustomerManualPaymentDialog } from "@customer-app/features/invoices/components/CustomerManualPaymentDialog";
import { useInvoiceListEnrichment } from "@customer-app/features/invoices/hooks/use-invoice-list-enrichment";
import { invoiceDisplayLabel } from "@customer-app/features/invoices/lib/invoice-list-labels";
import {
  customerInvoiceStatusBadgeClass,
  customerInvoiceStatusLabel,
} from "@customer-app/shared/lib/customer-invoice-status-label";
import { isCustomerTaxInvoiceUnpaidForModifyCancel } from "@customer-app/shared/types/customer-invoice.types";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { useCustomerSupportRoomResolve } from "@customer-app/shared/queries/customer-support-chat.query";
import { CustomerSupportChatPanel } from "@customer-app/features/messaging/components/CustomerSupportChatPanel";

export type DashboardAction =
  | "upcoming"
  | "bookings"
  | "month"
  | "invoices"
  | "unpaid"
  | "holds"
  | "contracts"
  | "chat";

const TITLES: Record<DashboardAction, { title: string; description: string }> = {
  upcoming: {
    title: "Upcoming visits",
    description: "Confirmed and pending bookings from today onward.",
  },
  bookings: {
    title: "My bookings",
    description: "Upcoming and past reservations.",
  },
  month: {
    title: "This month",
    description: "Bookings dated in the current calendar month.",
  },
  invoices: {
    title: "Invoices",
    description: "Pay issued invoices or review recent billing.",
  },
  unpaid: {
    title: "Unpaid invoices",
    description: "Issued invoices that still need payment.",
  },
  holds: {
    title: "Active holds",
    description: "Unit holding deposits currently on file.",
  },
  contracts: {
    title: "My contracts",
    description: "Service agreements linked to your account.",
  },
  chat: {
    title: "Support chat",
    description: "Message the property team without leaving Home.",
  },
};

function bookingUnitLabel(booking: CustomerBooking): string {
  const name = booking.unit_name?.trim();
  if (name) return name;
  return `Unit ${booking.unit_id}`;
}

function formatBaht(amount: number): string {
  return amount.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

type DashboardActionDialogProps = {
  action: DashboardAction | null;
  onOpenChange: (open: boolean) => void;
  bookings: CustomerBooking[];
  upcomingBookings: CustomerBooking[];
  bookingsThisMonth: CustomerBooking[];
  invoices: CustomerTaxInvoiceListItem[];
  unpaidInvoices: CustomerTaxInvoiceListItem[];
  holds: CustomerHoldingDepositAgreement[];
  contracts: TnntLeaseContractDto[];
  checkoutPending: boolean;
  manualPaymentPending: boolean;
  onPayNow: (inv: CustomerTaxInvoiceListItem) => void;
  onSelectBooking?: (booking: CustomerBooking) => void;
};

export function DashboardActionDialog({
  action,
  onOpenChange,
  bookings,
  upcomingBookings,
  bookingsThisMonth,
  invoices,
  unpaidInvoices,
  holds,
  contracts,
  checkoutPending,
  manualPaymentPending,
  onPayNow,
  onSelectBooking,
}: DashboardActionDialogProps) {
  const open = action != null;
  const meta = action ? TITLES[action] : null;
  const isChat = action === "chat";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "flex flex-col gap-0 overflow-hidden p-0",
          isChat
            ? "h-[min(92vh,40rem)] w-[min(96vw,42rem)] sm:max-w-2xl"
            : "max-h-[min(90vh,40rem)] w-[min(96vw,36rem)] sm:max-w-lg",
        )}
      >
        <DialogHeader className="shrink-0 space-y-1 border-b border-border px-5 py-4 text-left">
          <DialogTitle>{meta?.title}</DialogTitle>
          <DialogDescription>{meta?.description}</DialogDescription>
        </DialogHeader>
        {action ? (
          <div
            className={cn(
              "min-h-0",
              isChat ? "flex flex-1 flex-col" : "overflow-y-auto",
            )}
          >
            <ActionBody
              action={action}
              bookings={bookings}
              upcomingBookings={upcomingBookings}
              bookingsThisMonth={bookingsThisMonth}
              invoices={invoices}
              unpaidInvoices={unpaidInvoices}
              holds={holds}
              contracts={contracts}
              checkoutPending={checkoutPending}
              manualPaymentPending={manualPaymentPending}
              onPayNow={onPayNow}
              onSelectBooking={onSelectBooking}
            />
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function ActionBody(props: Omit<DashboardActionDialogProps, "action" | "onOpenChange"> & {
  action: DashboardAction;
}) {
  switch (props.action) {
    case "upcoming":
      return (
        <BookingList
          rows={props.upcomingBookings}
          empty="No upcoming visits."
          onSelect={props.onSelectBooking}
        />
      );
    case "bookings":
      return (
        <BookingList
          rows={props.bookings}
          empty="No bookings yet."
          onSelect={props.onSelectBooking}
        />
      );
    case "month":
      return (
        <BookingList
          rows={props.bookingsThisMonth}
          empty="No bookings this month."
          onSelect={props.onSelectBooking}
        />
      );
    case "invoices":
      return (
        <InvoiceList
          rows={props.invoices}
          empty="No invoices yet."
          checkoutPending={props.checkoutPending}
          manualPaymentPending={props.manualPaymentPending}
          onPayNow={props.onPayNow}
        />
      );
    case "unpaid":
      return (
        <InvoiceList
          rows={props.unpaidInvoices}
          empty="You're all paid up."
          checkoutPending={props.checkoutPending}
          manualPaymentPending={props.manualPaymentPending}
          onPayNow={props.onPayNow}
        />
      );
    case "holds":
      return <HoldList rows={props.holds} />;
    case "contracts":
      return <ContractList rows={props.contracts} />;
    case "chat":
      return <SupportChatBody />;
    default:
      return null;
  }
}

function EmptyNote({ children }: { children: string }) {
  return <p className="px-5 py-10 text-center text-sm text-muted-foreground">{children}</p>;
}

function BookingList({
  rows,
  empty,
  onSelect,
}: {
  rows: CustomerBooking[];
  empty: string;
  onSelect?: (booking: CustomerBooking) => void;
}) {
  if (rows.length === 0) return <EmptyNote>{empty}</EmptyNote>;
  return (
    <ul className="divide-y divide-border">
      {rows.map((b) => (
        <li key={b.id}>
          <button
            type="button"
            className="flex w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-accent/40"
            onClick={() => onSelect?.(b)}
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
              <Calendar className="size-4" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{bookingUnitLabel(b)}</p>
              <p className="text-xs text-muted-foreground">
                {formatBookingDateLabel(b.booking_date)}
                {b.slots?.length ? ` · ${formatSlotsRangeAmPm(b.slots)}` : ""}
                {` · ${customerStatusLabel(b.status)}`}
              </p>
            </span>
            <span className="shrink-0 text-sm font-semibold tabular-nums">
              ฿{b.total_price.toLocaleString()}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function InvoiceList({
  rows,
  empty,
  checkoutPending,
  manualPaymentPending,
  onPayNow,
}: {
  rows: CustomerTaxInvoiceListItem[];
  empty: string;
  checkoutPending: boolean;
  manualPaymentPending: boolean;
  onPayNow: (inv: CustomerTaxInvoiceListItem) => void;
}) {
  const [manualPayInvoice, setManualPayInvoice] =
    useState<CustomerTaxInvoiceListItem | null>(null);
  const { labelsForRow } = useInvoiceListEnrichment(rows);

  if (rows.length === 0) return <EmptyNote>{empty}</EmptyNote>;

  return (
    <>
      <ul className="divide-y divide-border">
        {rows.map((inv) => {
          const unpaid = isCustomerTaxInvoiceUnpaidForModifyCancel(inv.status);
          const labels = labelsForRow(inv);
          return (
            <li key={inv.id} className="space-y-2 px-5 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {labels.categoryLabel}
                  </p>
                  <p className="mt-1 text-sm font-semibold">{labels.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {inv.documentDate
                      ? new Date(inv.documentDate).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })
                      : "—"}
                    {labels.subtitle ? ` · ${labels.subtitle}` : ""}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-semibold tabular-nums">
                  ฿{formatBaht(inv.amount)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1",
                    customerInvoiceStatusBadgeClass(inv.status),
                  )}
                >
                  {customerInvoiceStatusLabel(inv.status)}
                </span>
                {unpaid ? (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="gap-1.5"
                      disabled={checkoutPending || manualPaymentPending}
                      onClick={() => setManualPayInvoice(inv)}
                    >
                      <Upload className="size-3.5" />
                      Manual
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      className="gap-1.5"
                      disabled={checkoutPending || manualPaymentPending}
                      onClick={() => onPayNow(inv)}
                    >
                      <ExternalLink className="size-3.5" />
                      Pay now
                    </Button>
                  </>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
      <CustomerManualPaymentDialog
        open={manualPayInvoice != null}
        onOpenChange={(open) => {
          if (!open) setManualPayInvoice(null);
        }}
        invoiceId={manualPayInvoice?.id ?? null}
        invoiceLabel={
          manualPayInvoice
            ? invoiceDisplayLabel(labelsForRow(manualPayInvoice))
            : undefined
        }
        onSuccess={() => setManualPayInvoice(null)}
      />
    </>
  );
}

function HoldList({ rows }: { rows: CustomerHoldingDepositAgreement[] }) {
  if (rows.length === 0) return <EmptyNote>No active unit holds.</EmptyNote>;
  return (
    <ul className="divide-y divide-border">
      {rows.map((hold) => {
        const daysLeft = daysUntilHoldEnd(hold.holdEndDate);
        return (
          <li key={hold.id} className="flex items-start gap-3 px-5 py-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <HandCoins className="size-4" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {holdingDepositUnitTitle(hold)}
              </p>
              <p className="text-xs text-muted-foreground">
                {holdingDepositStatusLabel(hold.status)} · until{" "}
                {formatHoldingDepositDate(hold.holdEndDate)}
                {daysLeft != null && daysLeft >= 0
                  ? ` · ${daysLeft === 0 ? "ends today" : `${daysLeft} day(s) left`}`
                  : ""}
              </p>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function ContractList({ rows }: { rows: TnntLeaseContractDto[] }) {
  if (rows.length === 0) return <EmptyNote>No contract on file yet.</EmptyNote>;
  return (
    <ul className="divide-y divide-border">
      {rows.map((contract) => {
        const form = leaseFormDataForContract(contract);
        return (
          <li key={contract.id} className="px-5 py-3">
            <p className="text-sm font-medium">
              {contract.status
                ? `${leaseContractStatusLabel(contract.status)}: ${leaseListTitle(contract)}`
                : leaseListTitle(contract)}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {leaseListSubtitle(contract, form)}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

function SupportChatBody() {
  const session = useAuthSession();
  const userId = session?.user.id?.trim() || "";
  const userName = session?.user.name?.trim() || "";
  const fallbackRoom = userId
    ? `support-${userId.replace(/[^a-zA-Z0-9_-]/g, "-")}-general`
    : "support";

  const { data, isPending, isError } = useCustomerSupportRoomResolve(
    userId,
    userName,
  );

  const targetRoom = useMemo(() => {
    if (!userId.trim()) return "";
    if (isPending) return "";
    if (isError) return fallbackRoom.trim();
    if (data) return (data.roomId?.trim() || fallbackRoom).trim();
    return fallbackRoom.trim();
  }, [userId, isPending, isError, data, fallbackRoom]);

  if (!targetRoom) {
    return <EmptyNote>Preparing support chat…</EmptyNote>;
  }

  return (
    <CustomerSupportChatPanel
      roomId={targetRoom}
      className="flex min-h-0 flex-1 flex-col"
    />
  );
}
