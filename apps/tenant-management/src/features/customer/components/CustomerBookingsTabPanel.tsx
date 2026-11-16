import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  bookingService,
  CustomerBookingFormDialog,
  type CustomerBooking,
  type CustomerBookingStatus,
} from "@repo/booking-reservation";
import { Button, EmptyState, cn } from "@repo/ui";
import { Calendar, CalendarCheck, Eye, Loader2, Plus, RefreshCw, Search } from "lucide-react";

interface Props {
  customerUserId: number | null;
  customerName?: string;
}

const CUSTOMER_BOOKING_STATUS_OPTIONS: Array<{
  value: "ALL" | CustomerBookingStatus;
  label: string;
}> = [
  { value: "ALL", label: "All statuses" },
  { value: "PENDING_APPROVAL", label: "Pending approval" },
  { value: "APPROVED", label: "Approved" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "REJECTED", label: "Rejected" },
];

function customerStatusBadgeClass(status: CustomerBookingStatus): string {
  const map: Record<CustomerBookingStatus, string> = {
    PENDING_APPROVAL: "bg-orange-50 text-orange-700 border-orange-200",
    APPROVED: "bg-sky-50 text-sky-700 border-sky-200",
    CONFIRMED: "bg-teal-50 text-teal-700 border-teal-200",
    CANCELLED: "bg-stone-100 text-stone-700 border-stone-200",
    REJECTED: "bg-red-50 text-red-700 border-red-200",
  };
  return map[status] ?? "bg-stone-100 text-stone-700 border-stone-200";
}

function formatCustomerStatus(status: CustomerBookingStatus): string {
  return status.replaceAll("_", " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
}

function formatMoney(amount: number | null | undefined, currency = "THB"): string {
  if (amount == null) return "—";
  try {
    return new Intl.NumberFormat("en-TH", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  return dateStr.slice(0, 10);
}

function formatSlots(slots: string[] | undefined): string {
  if (!slots || slots.length === 0) return "—";
  if (slots.length === 1) return slots[0]!;
  return `${slots[0]} – ${slots[slots.length - 1]} (${slots.length} slots)`;
}

export function CustomerBookingsTabPanel({ customerUserId, customerName }: Props) {
  const navigate = useNavigate();
  const [rows, setRows] = useState<CustomerBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [statusFilter, setStatusFilter] = useState<"ALL" | CustomerBookingStatus>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(t);
  }, [searchQuery]);

  const loadData = useCallback(() => {
    if (customerUserId == null || customerUserId <= 0) {
      setRows([]);
      setTotalCount(0);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);

    void bookingService
      .pageCustomerBookings({
        pageNumber: page,
        pageSize,
        sortBy: "createdAt",
        sortOrder: "DESC",
        filter: {
          customerId: customerUserId,
          bookingReference: debouncedQuery || undefined,
          status: statusFilter === "ALL" ? undefined : statusFilter,
        },
      })
      .then((res) => {
        if (cancelled) return;
        setRows(res.data);
        setTotalCount(res.totalCount);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : "Failed to load bookings";
        setError(msg);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [customerUserId, page, pageSize, debouncedQuery, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshKey]);

  // Listen to cross-module booking change events
  useEffect(() => {
    const handleChanged = () => setRefreshKey((k) => k + 1);
    window.addEventListener("property-booking-changed", handleChanged);
    return () => {
      window.removeEventListener("property-booking-changed", handleChanged);
    };
  }, []);

  if (customerUserId == null || customerUserId <= 0) {
    return (
      <div className="rounded-lg border border-stone-200 bg-white p-6 shadow-sm">
        <EmptyState
          icon={CalendarCheck}
          title="Bookings need a Lily user id"
          description="Link this member to a Lily user (profile shows “Lily user id”) so customer bookings can be listed and created."
        />
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <div className="flex flex-col gap-4">
      {/* Search & Actions Bar */}
      <div className="flex flex-col gap-3 rounded-lg border border-stone-200 bg-stone-50/50 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search booking reference..."
              className="w-full rounded-md border border-stone-200 bg-white py-1.5 pl-9 pr-3 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="flex items-center gap-1.5 text-sm">
            <span className="text-xs font-medium text-stone-500">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as typeof statusFilter);
                setPage(1);
              }}
              className="h-8 rounded-md border border-stone-200 bg-white px-2.5 text-xs text-stone-700 focus:border-primary focus:outline-none"
            >
              {CUSTOMER_BOOKING_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setRefreshKey((k) => k + 1)}
            className="h-8 text-stone-600 hover:text-stone-900"
            title="Refresh bookings"
          >
            <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            className="h-8 gap-1.5 text-xs"
            onClick={() => setShowCreateDialog(true)}
          >
            <Plus className="size-3.5" />
            New booking
          </Button>
        </div>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-900">
          {error}
        </div>
      ) : null}

      {/* Bookings Table Card */}
      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50/75 text-xs font-semibold text-stone-600">
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Unit</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Time & Slots</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-center">Need Approval</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading && rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-sm text-stone-500">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Loader2 className="size-5 animate-spin text-stone-400" />
                      <span>Loading bookings...</span>
                    </div>
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center">
                    <EmptyState
                      icon={Calendar}
                      title="No bookings found"
                      description={
                        searchQuery || statusFilter !== "ALL"
                          ? "No bookings matched your filter criteria."
                          : `No bookings found for ${customerName || "this customer"}.`
                      }
                    />
                    <div className="mt-4 flex justify-center">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="gap-1.5"
                        onClick={() => setShowCreateDialog(true)}
                      >
                        <Plus className="size-3.5" />
                        Create booking
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : (
                rows.map((r) => {
                  const detailPath = `/bookings/customer-bookings/${r.id}`;
                  return (
                    <tr
                      key={r.id}
                      onClick={() => navigate(detailPath)}
                      className="cursor-pointer transition-colors hover:bg-stone-50/80"
                    >
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-stone-900">
                        <Link
                          to={detailPath}
                          onClick={(e) => e.stopPropagation()}
                          className="text-primary hover:underline"
                        >
                          {r.booking_reference || `#${r.id}`}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-xs text-stone-800">
                        {r.unit_name ? (
                          <span className="font-medium">{r.unit_name}</span>
                        ) : r.unit_id ? (
                          <span className="font-mono text-stone-600">Unit #{r.unit_id}</span>
                        ) : (
                          <span className="text-stone-400">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-stone-700">
                        {formatDate(r.booking_date)}
                      </td>
                      <td className="px-4 py-3 text-xs text-stone-600">
                        {formatSlots(r.slots)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs font-medium text-stone-900">
                        {formatMoney(r.total_price, r.currency_code)}
                      </td>
                      <td className="px-4 py-3 text-center text-xs">
                        {r.need_approval ? (
                          <span className="inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 border border-amber-200">
                            Required
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                            No
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
                            customerStatusBadgeClass(r.status),
                          )}
                        >
                          {formatCustomerStatus(r.status)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-xs">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 gap-1 px-2 text-stone-600 hover:text-stone-900"
                          asChild
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Link to={detailPath}>
                            <Eye className="size-3.5" />
                            View
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination footer */}
        {totalCount > 0 ? (
          <div className="flex flex-col gap-2 border-t border-stone-200 bg-stone-50/50 px-4 py-3 text-xs text-stone-600 sm:flex-row sm:items-center sm:justify-between">
            <div>
              Showing <span className="font-medium text-stone-900">{(page - 1) * pageSize + 1}</span> to{" "}
              <span className="font-medium text-stone-900">
                {Math.min(page * pageSize, totalCount)}
              </span>{" "}
              of <span className="font-medium text-stone-900">{totalCount}</span> bookings
            </div>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 px-2.5 text-xs"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <span className="px-2 font-medium text-stone-800">
                {page} / {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 px-2.5 text-xs"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Create Booking Wizard Modal */}
      {showCreateDialog ? (
        <CustomerBookingFormDialog
          open={showCreateDialog}
          onOpenChange={setShowCreateDialog}
          initialCustomerUserId={customerUserId}
          onSuccess={() => {
            setShowCreateDialog(false);
            setRefreshKey((k) => k + 1);
          }}
        />
      ) : null}
    </div>
  );
}
