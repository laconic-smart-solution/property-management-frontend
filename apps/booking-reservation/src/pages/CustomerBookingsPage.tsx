import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { usePagination } from "@repo/hooks";
import {
  Button,
  ConfirmAlertModal,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@repo/ui";
import { FileText, Search } from "lucide-react";
import { TablePagination } from "../components/TablePagination";
import { extractApiErrorMessage } from "../shared/api/extract-api-error-message";
import { bookingService } from "../shared/services/booking.service";
import type {
  CustomerBooking,
  CustomerBookingAdminActionStatus,
  CustomerBookingStatus,
  ReservationSummary,
} from "../shared/types/booking.types";

function customerStatusBadgeClass(status: CustomerBookingStatus): string {
  const map: Record<CustomerBookingStatus, string> = {
    PENDING_APPROVAL: "bg-orange-50 text-orange-700",
    APPROVED: "bg-sky-50 text-sky-700",
    CONFIRMED: "bg-teal-50 text-teal-700",
    CANCELLED: "bg-red-50 text-red-700",
    REJECTED: "bg-stone-100 text-stone-700",
  };
  return map[status];
}

function formatCustomerStatus(status: CustomerBookingStatus): string {
  return status.replaceAll("_", " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
}

export function CustomerBookingsPage() {
  const [rows, setRows] = useState<CustomerBooking[]>([]);
  const [summary, setSummary] = useState<ReservationSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | CustomerBookingStatus>("ALL");
  const [totalCount, setTotalCount] = useState(0);
  const [selected, setSelected] = useState<CustomerBooking | null>(null);
  const { page, pageSize, setPage, setPageSize } = usePagination({
    defaultPage: 1,
    defaultPageSize: 10,
  });
  const [confirmAction, setConfirmAction] = useState<{
    id: string;
    nextStatus: CustomerBookingAdminActionStatus;
    title: string;
    description: string;
    destructive?: boolean;
  } | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQuery(query.trim()), 400);
    return () => window.clearTimeout(t);
  }, [query]);

  useEffect(() => {
    void bookingService
      .getReservationSummary()
      .then(setSummary)
      .catch(() => setSummary(null));
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void bookingService
      .pageCustomerBookings({
        pageNumber: page,
        pageSize,
        sortBy: "createdAt",
        sortOrder: "DESC",
        filter: {
          bookingReference: debouncedQuery || undefined,
          status: statusFilter === "ALL" ? undefined : statusFilter,
        },
      })
      .then((res) => {
        if (cancelled) return;
        setRows(res.data);
        setTotalCount(res.totalCount);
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
  }, [page, pageSize, debouncedQuery, statusFilter]);

  useEffect(() => {
    setPage(1);
  }, [debouncedQuery, statusFilter, pageSize]);

  const selectedSlots = useMemo(() => selected?.slots ?? [], [selected]);

  async function applyStatus(id: string, nextStatus: CustomerBookingAdminActionStatus) {
    try {
      const updated = await bookingService.updateCustomerBookingStatus(id, nextStatus);
      if (!updated) return;
      setRows((prev) => prev.map((r) => (r.id === id ? updated : r)));
      setSelected((prev) => (prev && prev.id === id ? updated : prev));
    } catch (e: unknown) {
      setLoadError(extractApiErrorMessage(e));
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-stone-200 bg-white px-5 py-4">
          <p className="text-xs font-medium text-stone-500">Total bookings</p>
          <p className="mt-1 text-2xl font-semibold text-stone-900">
            {summary?.total_bookings ?? 0}
          </p>
        </div>
        <div className="rounded-xl border border-orange-200 bg-orange-50/50 px-5 py-4">
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-orange-500" />
            <p className="text-xs font-medium text-orange-700">Pending</p>
          </div>
          <p className="mt-1 text-2xl font-semibold text-orange-900">
            {summary?.pending ?? 0}
          </p>
        </div>
        <div className="rounded-xl border border-teal-200 bg-teal-50/50 px-5 py-4">
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-teal-500" />
            <p className="text-xs font-medium text-teal-700">Checked in</p>
          </div>
          <p className="mt-1 text-2xl font-semibold text-teal-900">
            {summary?.checked_in ?? 0}
          </p>
        </div>
        <div className="rounded-xl border border-[#E7AE59]/30 bg-[#FDF6EB] px-5 py-4">
          <p className="text-xs font-medium text-[#8B6520]">Revenue</p>
          <p className="mt-1 text-2xl font-semibold text-[#8B6520]">
            ฿
            {(summary?.revenue ?? 0).toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}
          </p>
        </div>
      </div>

      {loadError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {loadError}
        </div>
      ) : null}

      <div className="flex flex-col gap-3 rounded-lg border border-stone-200 bg-stone-50/50 px-3 py-2 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-md border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm"
            placeholder="Search booking reference"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="w-full rounded-md border border-stone-200 bg-white px-3 py-2 text-sm sm:w-[180px]"
        >
          <option value="ALL">All statuses</option>
          <option value="PENDING_APPROVAL">Pending approval</option>
          <option value="APPROVED">Approved</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="REJECTED">Rejected</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
        <table className="w-full">
          <thead>
            <tr className="border-b border-stone-200 bg-stone-50">
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500">Reference</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500">Unit</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500">Date</th>
              <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-stone-500">Amount</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500">Need approval</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500">Status</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {loading ? (
              <tr>
                <td className="px-4 py-6 text-sm text-stone-500" colSpan={7}>
                  Loading customer bookings...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td className="px-4 py-6 text-sm text-stone-500" colSpan={7}>
                  No customer bookings found.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id} className="transition-colors hover:bg-stone-50/50">
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      className="font-mono text-sm font-medium text-stone-900 hover:text-[#D49A42]"
                      onClick={() => setSelected(r)}
                    >
                      {r.booking_reference || r.id}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-sm text-stone-700">{r.unit_id}</td>
                  <td className="px-4 py-3 text-sm text-stone-700">{r.booking_date}</td>
                  <td className="px-4 py-3 text-right text-sm font-medium text-stone-900">
                    ฿{r.total_price.toLocaleString()} {r.currency_code}
                  </td>
                  <td className="px-4 py-3 text-sm text-stone-700">{r.need_approval ? "Yes" : "No"}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${customerStatusBadgeClass(r.status)}`}>
                      {formatCustomerStatus(r.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button variant="outline" size="sm" asChild>
                        <Link
                          to={`/billing/tax-invoice/new?${new URLSearchParams({
                            bookingReference: r.booking_reference || r.id,
                            bookingId: r.id,
                          }).toString()}`}
                        >
                          <FileText className="size-3.5" />
                          Tax invoice
                        </Link>
                      </Button>
                      {r.status === "PENDING_APPROVAL" ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmAction({
                                id: r.id,
                                nextStatus: "APPROVED",
                                title: "Approve booking?",
                                description: `Approve ${r.booking_reference || r.id}.`,
                              })
                            }
                            className="rounded-md bg-teal-600 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-teal-700"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmAction({
                                id: r.id,
                                nextStatus: "REJECTED",
                                title: "Reject booking?",
                                description: `Reject ${r.booking_reference || r.id}.`,
                                destructive: true,
                              })
                            }
                            className="rounded-md border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                          >
                            Reject
                          </button>
                        </>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <TablePagination
          page={page}
          pageSize={pageSize}
          totalCount={totalCount}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      <Drawer direction="right" open={selected != null} onOpenChange={(open) => !open && setSelected(null)}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Customer booking detail</DrawerTitle>
            <DrawerDescription>
              {selected?.booking_reference || selected?.id || "-"}
            </DrawerDescription>
          </DrawerHeader>
          {selected ? (
            <div className="space-y-3 px-5 py-4 text-sm">
              <Info label="Status" value={formatCustomerStatus(selected.status)} />
              <Info label="Unit" value={selected.unit_id} />
              <Info label="Booking date" value={selected.booking_date} />
              <Info label="Need approval" value={selected.need_approval ? "Yes" : "No"} />
              <Info label="Amount" value={`฿${selected.total_price.toLocaleString()} ${selected.currency_code}`} />
              <Info label="Created at" value={selected.created_at || "-"} />
              <div>
                <p className="text-stone-500">Slots</p>
                <p className="text-stone-900">
                  {selectedSlots.length > 0 ? selectedSlots.join(", ") : "-"}
                </p>
              </div>
            </div>
          ) : null}
        </DrawerContent>
      </Drawer>

      <ConfirmAlertModal
        open={confirmAction != null}
        onOpenChange={(open) => {
          if (!open) setConfirmAction(null);
        }}
        title={confirmAction?.title ?? "Confirm action"}
        description={confirmAction?.description}
        destructive={confirmAction?.destructive}
        confirmLabel="Confirm"
        onConfirm={async () => {
          if (!confirmAction) return;
          await applyStatus(confirmAction.id, confirmAction.nextStatus);
        }}
      />
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <p className="text-sm">
      <span className="text-stone-500">{label}:</span>{" "}
      <span className="text-stone-900">{value}</span>
    </p>
  );
}
