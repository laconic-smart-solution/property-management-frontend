import { getAccessToken, readSessionFromCookies } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";
import { DocumentManager } from "@repo/document-manager";
import {
  Button,
  ConfirmAlertModal,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Label,
  RadioGroup,
  RadioGroupItem,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  cn,
  showToast,
} from "@repo/ui";
import { Building2, CheckCircle2, FileText, KeyRound, Pencil, UserRound } from "lucide-react";
import type { PrtyUnitDto } from "@repo/property-management/src/shared/types/prty-api.types";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { extractApiErrorMessage } from "../shared/api/extract-api-error-message";
import { getPrtyUnitById } from "../shared/api/prty-units-api";
import { getBookingTaxInvoices, type TaxInvoiceListItem } from "../shared/api/lily-tax-invoice-api";
import { bookingService } from "../shared/services/booking.service";
import type { CustomerBooking, CustomerBookingStatus } from "../shared/types/booking.types";
import { BookingTimeRangeSummary } from "../components/BookingTimeRangeSummary";
import { PageHeader } from "../components/PageHeader";
import { WalkInPassPanel } from "../components/WalkInPassPanel";
import { adminMinBookingDurationMinutes } from "../shared/lib/booking-time-range-adjust";
import { canAdminEditCustomerBookingStatus } from "../shared/lib/admin-customer-booking-edit";
import { SmallServicesSection } from "../features/small-service/SmallServicesSection";
import {
  type BookingNavState,
  customerBookingBreadcrumbs,
} from "../shared/lib/customer-booking-breadcrumbs";

const CUSTOMER_BOOKING_STATUS_OPTIONS: CustomerBookingStatus[] = [
  "PENDING_APPROVAL",
  "APPROVED",
  "CONFIRMED",
  "CANCELLED",
  "REJECTED",
];

const CUSTOMER_BOOKING_STATUS_DESCRIPTIONS: Record<CustomerBookingStatus, string> = {
  PENDING_APPROVAL: "Awaiting staff review before approval.",
  APPROVED: "Staff approved; booking can move toward confirmation.",
  CONFIRMED: "Booking is confirmed for the selected slot(s).",
  CANCELLED: "Cancelled — slot may be released depending on policy.",
  REJECTED: "Staff rejected this booking request.",
};

function customerStatusBadgeClass(status: CustomerBookingStatus): string {
  const map: Record<CustomerBookingStatus, string> = {
    PENDING_APPROVAL: "bg-orange-50 text-orange-700",
    APPROVED: "bg-sky-50 text-sky-700",
    CONFIRMED: "bg-teal-50 text-teal-700",
    CANCELLED: "bg-stone-100 text-stone-700",
    REJECTED: "bg-red-50 text-red-700",
  };
  return map[status];
}

function formatCustomerStatus(status: CustomerBookingStatus): string {
  return status.replaceAll("_", " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
}

function formatDateTime(value: string): string {
  if (!value) return "-";
  try {
    return new Date(value).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return value;
  }
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <p className="text-sm">
      <span className="text-stone-500">{label}:</span>{" "}
      <span className="text-stone-900">{value}</span>
    </p>
  );
}

export function CustomerBookingDetailPage() {
  const { bookingId = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const navState = (location.state as ({ booking?: CustomerBooking } & BookingNavState) | null) ?? null;
  const stateBooking = navState?.booking ?? null;
  const fromPath = navState?.from ?? null;
  const [booking, setBooking] = useState<CustomerBooking | null>(stateBooking);
  const [loading, setLoading] = useState(stateBooking == null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [invoiceRows, setInvoiceRows] = useState<TaxInvoiceListItem[]>([]);
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [invoiceError, setInvoiceError] = useState<string | null>(null);
  const [invoiceRefreshKey, setInvoiceRefreshKey] = useState(0);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [statusDraft, setStatusDraft] = useState<CustomerBookingStatus>("PENDING_APPROVAL");
  const [statusSaving, setStatusSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [unitDetail, setUnitDetail] = useState<PrtyUnitDto | null>(null);
  const documentUploadedBy = useMemo(() => {
    const u = readSessionFromCookies()?.user;
    return u?.name?.trim() || u?.email?.trim() || "";
  }, []);

  useEffect(() => {
    if (!bookingId) return;
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void bookingService
      .getCustomerBookingByIdAdmin(bookingId)
      .then((row) => {
        if (cancelled) return;
        setBooking(row ?? null);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setLoadError(extractApiErrorMessage(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [bookingId]);

  useEffect(() => {
    const contractId = booking?.booking_contract_id ?? Number(bookingId);
    const n = Number.isFinite(contractId) && contractId > 0 ? contractId : Number(bookingId);
    if (!Number.isFinite(n) || n <= 0) {
      setInvoiceRows([]);
      return;
    }
    let cancelled = false;
    setInvoiceLoading(true);
    setInvoiceError(null);
    void getBookingTaxInvoices(n, {
      taxInvoiceNumber: booking?.tax_invoice_number || booking?.booking_reference,
    })
      .then((rows) => {
        if (cancelled) return;
        setInvoiceRows(rows);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setInvoiceError(extractApiErrorMessage(e));
      })
      .finally(() => {
        if (!cancelled) setInvoiceLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [bookingId, booking?.booking_contract_id, booking?.tax_invoice_number, booking?.booking_reference, invoiceRefreshKey]);

  useEffect(() => {
    const unitId = booking?.prty_unit_id;
    if (unitId == null || !Number.isFinite(unitId)) {
      setUnitDetail(null);
      return;
    }
    let cancelled = false;
    void getPrtyUnitById(unitId)
      .then((unit) => {
        if (!cancelled) setUnitDetail(unit);
      })
      .catch(() => {
        if (!cancelled) setUnitDetail(null);
      });
    return () => {
      cancelled = true;
    };
  }, [booking?.prty_unit_id]);

  const bookingSlotMinutes = useMemo(
    () =>
      unitDetail != null ? adminMinBookingDurationMinutes(unitDetail, 60) : null,
    [unitDetail],
  );

  if (loading) {
    return (
      <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-6">
        <p className="text-sm text-stone-500">Loading booking detail...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="space-y-4 rounded-xl border border-red-200 bg-red-50 p-6">
        <p className="text-sm text-red-800">{loadError}</p>
      </div>
    );
  }

  if (!booking || booking.id !== bookingId) {
    return (
      <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-6">
        <p className="text-sm text-stone-500">Booking not found.</p>
      </div>
    );
  }

  const showDoorPin =
    booking.status === "CONFIRMED" &&
    Boolean(booking.booking_reference) &&
    (Boolean(unitDetail?.isDayPass) || booking.walk_in_pass != null);

  async function applyStatus(next: CustomerBookingStatus) {
    if (!booking) return;
    setStatusSaving(true);
    try {
      const updated = await bookingService.updateCustomerBookingStatus(booking.id, next);
      if (!updated) return;
      setBooking(updated);
      setStatusDialogOpen(false);
      if (updated.door_pin_warning) {
        showToast.warning({ title: "Door PIN not removed", description: updated.door_pin_warning });
      } else {
        showToast.success({
          title: "Status updated",
          description: `Set to ${formatCustomerStatus(next)}`,
        });
      }
    } catch (e: unknown) {
      showToast.error({
        title: "Could not update status",
        description: extractApiErrorMessage(e),
      });
    } finally {
      setStatusSaving(false);
    }
  }

  const invoiceQuery = new URLSearchParams({
    bookingReference: booking.booking_reference || booking.id,
    bookingId: booking.id,
  }).toString();

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={customerBookingBreadcrumbs({
          from: fromPath,
          leaf: booking.booking_reference || booking.id,
        })}
        title={
          <span className="inline-flex flex-wrap items-center gap-2">
            Booking detail
            <span
              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${customerStatusBadgeClass(booking.status)}`}
            >
              {formatCustomerStatus(booking.status)}
            </span>
          </span>
        }
        actions={
          <>
            {booking.status === "APPROVED" ? (
              <Button
                type="button"
                size="sm"
                disabled={statusSaving}
                onClick={() => setConfirmOpen(true)}
              >
                <CheckCircle2 className="size-3.5" />
                Confirm booking
              </Button>
            ) : null}
            {canAdminEditCustomerBookingStatus(booking.status) ? (
              <Button variant="default" size="sm" asChild>
                <Link to={`/bookings/customer-bookings/${booking.id}/edit`}>
                  <Pencil className="size-3.5" />
                  Edit booking
                </Link>
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="border-amber-500/50 text-amber-700 hover:bg-amber-50 hover:text-amber-800"
              onClick={() => {
                setStatusDraft(booking.status);
                setStatusDialogOpen(true);
              }}
            >
              Change status
            </Button>
            {booking.status === "CANCELLED" ? (
              <Button
                variant="outline"
                size="sm"
                className="border-primary/50 text-primary hover:bg-primary/10 hover:text-primary"
                disabled
              >
                <FileText className="size-3.5" />
                Tax invoice
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="border-primary/50 text-primary hover:bg-primary/10 hover:text-primary"
                asChild
              >
                <Link to={`/billing/tax-invoice/new?${invoiceQuery}`}>
                  <FileText className="size-3.5" />
                  Tax invoice
                </Link>
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-2">
        {showDoorPin ? (
          <section className="rounded-xl border border-stone-200 bg-white p-4 md:col-span-2">
            <h2 className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-stone-900">
              <KeyRound className="size-4 text-stone-500" />
              Door PIN
            </h2>
            <WalkInPassPanel
              key={booking.id}
              bookingReference={booking.booking_reference}
              initialPass={booking.walk_in_pass}
            />
          </section>
        ) : null}
        <section className="rounded-xl border border-stone-200 bg-white p-4 md:col-span-2">
          <h2 className="text-sm font-semibold text-stone-900">Booking overview</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Info label="Reference" value={booking.booking_reference || booking.id} />
            {booking.contract_reference && (
              <Info label="Contract reference" value={booking.contract_reference} />
            )}
            {booking.contract_status && (
              <Info label="Contract status" value={booking.contract_status} />
            )}
            {booking.confirmed_at && (
              <Info
                label="Confirmed by"
                value={`${booking.confirmed_by_name || "Unknown"} · ${formatDateTime(booking.confirmed_at)}`}
              />
            )}
            {booking.tax_invoice_number && (
              <p className="text-sm">
                <span className="text-stone-500">Tax Invoice:</span>{" "}
                <Link
                  to={
                    booking.tax_invoice_id
                      ? `/billing/tax-invoice/${booking.tax_invoice_id}`
                      : `/billing/invoices`
                  }
                  className="font-medium text-primary hover:underline"
                >
                  {booking.tax_invoice_number}
                </Link>
              </p>
            )}
            <Info label="Booking date" value={booking.booking_date || "-"} />
            <Info label="Need approval" value={booking.need_approval ? "Yes" : "No"} />
            <Info
              label="Amount"
              value={`฿${booking.total_price.toLocaleString()} ${booking.currency_code}`}
            />
            <Info label="Created at" value={formatDateTime(booking.created_at || "")} />
            <div className="sm:col-span-2">
              <BookingTimeRangeSummary
                slots={booking.slots}
                slotMinutes={bookingSlotMinutes}
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-stone-200 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-900">
              <Building2 className="size-4 text-stone-500" />
              Unit information
            </h2>
            {booking.prty_unit_id != null ? (
              <Button
                size="sm"
                variant="outline"
                className="border-sky-500/50 text-sky-700 hover:bg-sky-50 hover:text-sky-800"
                asChild
              >
                <Link to={`/properties/units/${booking.prty_unit_id}`}>View unit detail</Link>
              </Button>
            ) : null}
          </div>
          <div className="mt-3 space-y-2">
            <Info label="Unit ID" value={booking.unit_id || "-"} />
            <Info label="Unit name" value={booking.unit_name || "-"} />
            <Info
              label="Property unit ID"
              value={booking.prty_unit_id != null ? String(booking.prty_unit_id) : "-"}
            />
          </div>
        </section>

        <section className="rounded-xl border border-stone-200 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-900">
              <UserRound className="size-4 text-stone-500" />
              Customer information
            </h2>
            {booking.customer_id ? (
              <Button
                size="sm"
                variant="outline"
                className="border-sky-500/50 text-sky-700 hover:bg-sky-50 hover:text-sky-800"
                asChild
              >
                <Link to={`/tenants/${booking.customer_id}`}>View customer detail</Link>
              </Button>
            ) : null}
          </div>
          <div className="mt-3 space-y-2">
            <Info label="Name" value={booking.customer_name || "-"} />
            <Info label="Email" value={booking.customer_email || "-"} />
          </div>
        </section>
      </div>

      <Tabs defaultValue="documents" className="w-full">
        <TabsList className="inline-flex h-auto w-full max-w-md justify-start gap-1 rounded-lg border border-border bg-muted/40 p-1 sm:w-auto">
          <TabsTrigger
            value="documents"
            className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm"
          >
            Documents
          </TabsTrigger>
          <TabsTrigger
            value="invoices"
            className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm"
          >
            Invoices
          </TabsTrigger>
          <TabsTrigger
            value="services"
            className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm"
          >
            Services
          </TabsTrigger>
        </TabsList>

        <TabsContent value="documents" className="mt-4 focus-visible:ring-0">
          <div className="rounded-lg border border-border bg-card p-5 shadow-sm">
            <DocumentManager
              entityType="CUSTOMER_BOOKING"
              entityId={Number(booking.id)}
              title="Booking documents"
              uploadedBy={documentUploadedBy}
              prtyApiOrigin={appEnv.prtyApiOrigin}
              getAccessToken={() => getAccessToken() ?? undefined}
              paginationPageParam="bookDocPage"
              paginationPageSizeParam="bookDocPageSize"
            />
          </div>
        </TabsContent>

        <TabsContent value="invoices" className="mt-4 focus-visible:ring-0">
          <div className="rounded-lg border border-border bg-card p-5 shadow-sm">
            {invoiceLoading ? (
              <p className="text-sm text-stone-500">Loading invoices...</p>
            ) : invoiceError ? (
              <p className="text-sm text-red-700">{invoiceError}</p>
            ) : invoiceRows.length === 0 ? (
              <p className="text-sm text-stone-500">No invoices for this booking.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="px-3 py-2">Invoice #</th>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">Customer</th>
                      <th className="px-3 py-2">Amount</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoiceRows.map((row) => (
                      <tr
                        key={row.id}
                        aria-label={`Open tax invoice ${row.taxInvoiceNumber?.trim() || `#${row.id}`}`}
                        className="cursor-pointer border-b transition-colors hover:bg-muted/80"
                        onClick={(e) => {
                          if (!(e.target instanceof HTMLElement)) return;
                          if (
                            e.target.closest(
                              "a, button, input, select, textarea, [role='button'], [role='menuitem']",
                            )
                          ) {
                            return;
                          }
                          navigate(`/billing/tax-invoice/${row.id}`);
                        }}
                      >
                        <td className="px-3 py-2 font-medium">
                          {row.taxInvoiceNumber?.trim() || `#${row.id}`}
                        </td>
                        <td className="px-3 py-2">{row.documentDate || "-"}</td>
                        <td className="px-3 py-2">{row.customerName || "-"}</td>
                        <td className="px-3 py-2">
                          {typeof row.grandTotal === "number"
                            ? `฿${row.grandTotal.toLocaleString()}`
                            : row.grandTotal ?? "-"}
                        </td>
                        <td className="px-3 py-2">{row.status || "-"}</td>
                        <td className="px-3 py-2 text-right">
                          <Button variant="outline" size="sm" asChild>
                            <Link to={`/billing/tax-invoice/${row.id}`}>
                              View detail
                            </Link>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="services" className="mt-4 focus-visible:ring-0">
          <SmallServicesSection
            entityType="BOOKING"
            entityId={Number(booking.id)}
            onInvoiceCreated={() => {
              setInvoiceRefreshKey((k) => k + 1);
            }}
          />
        </TabsContent>
      </Tabs>

      <ConfirmAlertModal
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Confirm booking?"
        description={
          unitDetail?.isDayPass
            ? "Checks the guest in and creates the door PIN. This can take up to a minute."
            : "Checks the guest in."
        }
        confirmLabel={statusSaving ? "Confirming…" : "Confirm"}
        pending={statusSaving}
        onConfirm={() => applyStatus("CONFIRMED")}
      />

      <Dialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change booking status</DialogTitle>
            <DialogDescription>
              {booking.booking_reference?.trim() || `Booking #${booking.id}`}
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[50vh] space-y-3 overflow-y-auto">
            <p className="text-sm font-medium text-stone-700">New status</p>
            <RadioGroup
              value={statusDraft}
              onValueChange={(v) => setStatusDraft(v as CustomerBookingStatus)}
              disabled={statusSaving}
              className="grid gap-2"
            >
              {CUSTOMER_BOOKING_STATUS_OPTIONS.map((s) => {
                const sid = `booking-detail-status-${s}`;
                const selected = statusDraft === s;
                return (
                  <Label
                    key={s}
                    htmlFor={sid}
                    className={cn(
                      "flex cursor-pointer gap-3 rounded-lg border bg-white p-3 transition-colors",
                      selected
                        ? "border-stone-400 bg-stone-50 ring-1 ring-stone-300/80"
                        : "border-stone-200 hover:border-stone-300",
                    )}
                  >
                    <RadioGroupItem value={s} id={sid} className="mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <span className="text-sm font-semibold text-stone-900">
                        {formatCustomerStatus(s)}
                      </span>
                      <p className="mt-0.5 text-xs leading-snug text-stone-600">
                        {CUSTOMER_BOOKING_STATUS_DESCRIPTIONS[s]}
                      </p>
                    </div>
                  </Label>
                );
              })}
            </RadioGroup>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setStatusDialogOpen(false)}
              disabled={statusSaving}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={statusSaving || statusDraft === booking.status}
              onClick={() => void applyStatus(statusDraft)}
            >
              {statusSaving ? "Saving…" : "Save status"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
