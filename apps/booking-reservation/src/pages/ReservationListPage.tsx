import { useEffect, useMemo, useState } from "react";
import { usePagination } from "@repo/hooks";
import { ConfirmAlertModal, TableSkeletonRows } from "@repo/ui";
import { Search } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { TablePagination } from "../components/TablePagination";
import { extractApiErrorMessage } from "../shared/api/extract-api-error-message";
import { currentLocationKey } from "../shared/lib/customer-booking-breadcrumbs";
import { bookingService } from "../shared/services/booking.service";
import type {
  Reservation,
  ReservationSummary,
} from "../shared/types/booking.types";

function statusBadgeClass(status: Reservation["status"]): string {
  const map: Record<Reservation["status"], string> = {
    PENDING: "bg-orange-50 text-orange-700",
    CONFIRMED: "bg-indigo-50 text-indigo-700",
    CHECKED_IN: "bg-teal-50 text-teal-700",
    CHECKED_OUT: "bg-stone-100 text-stone-600",
    CANCELLED: "bg-red-50 text-red-700",
    NO_SHOW: "bg-red-50 text-red-700",
  };
  return map[status];
}

function statusDotClass(status: Reservation["status"]): string {
  const map: Record<Reservation["status"], string> = {
    PENDING: "bg-orange-500",
    CONFIRMED: "bg-indigo-500",
    CHECKED_IN: "bg-teal-500",
    CHECKED_OUT: "bg-stone-400",
    CANCELLED: "bg-red-500",
    NO_SHOW: "bg-red-500",
  };
  return map[status];
}

function sourceBadgeClass(source: Reservation["source"]): string {
  const map: Record<Reservation["source"], string> = {
    DIRECT: "bg-[#FDF6EB] text-[#8B6520]",
    ONLINE: "bg-indigo-50 text-indigo-700",
    AGENT: "bg-violet-50 text-violet-700",
  };
  return map[source];
}

function formatStatus(status: Reservation["status"]): string {
  const map: Record<Reservation["status"], string> = {
    PENDING: "Pending",
    CONFIRMED: "Confirmed",
    CHECKED_IN: "Checked in",
    CHECKED_OUT: "Checked out",
    CANCELLED: "Cancelled",
    NO_SHOW: "No show",
  };
  return map[status];
}

export function ReservationListPage() {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const fromKey = currentLocationKey(pathname, search);
  const [rows, setRows] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [summary, setSummary] = useState<ReservationSummary | null>(null);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [tab, setTab] = useState<
    "ALL" | "UPCOMING" | "IN_HOUSE" | "COMPLETED" | "CANCELLED"
  >("ALL");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | Reservation["status"]
  >("ALL");
  const [sourceFilter, setSourceFilter] = useState<
    "ALL" | Reservation["source"]
  >("ALL");
  const { page, pageSize, setPage, setPageSize } = usePagination({
    defaultPage: 1,
    defaultPageSize: 10,
  });
  const [confirmAction, setConfirmAction] = useState<{
    id: string;
    nextStatus: Reservation["status"];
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
      .listReservations({
        q: debouncedQuery || undefined,
        status: statusFilter === "ALL" ? undefined : statusFilter,
        source: sourceFilter === "ALL" ? undefined : sourceFilter,
        tab,
      })
      .then((data) => {
        if (!cancelled) {
          setRows(data);
          setLoadError(null);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setLoadError(extractApiErrorMessage(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, tab, statusFilter, sourceFilter]);

  const totalCount = rows.length;
  const paged = useMemo(
    () => rows.slice((page - 1) * pageSize, page * pageSize),
    [rows, page, pageSize],
  );

  useEffect(() => {
    setPage(1);
  }, [debouncedQuery, tab, statusFilter, sourceFilter, pageSize]);

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    if (page > totalPages) setPage(totalPages);
  }, [totalCount, pageSize, page]);

  async function quickStatus(id: string, status: Reservation["status"]) {
    try {
      const next = await bookingService.updateReservationStatus(id, status);
      if (!next) return;
      setRows((prev) => prev.map((r) => (r.id === id ? next : r)));
      const s = await bookingService.getReservationSummary().catch(() => null);
      if (s) setSummary(s);
    } catch {
      setLoadError("Could not update reservation.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-stone-200 bg-white px-5 py-4">
          <p className="text-xs font-medium text-stone-500">Total bookings</p>
          <p className="mt-1 text-2xl font-semibold text-stone-900">
            {summary?.total_bookings ?? rows.length}
          </p>
        </div>
        <div className="rounded-xl border border-orange-200 bg-orange-50/50 px-5 py-4">
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-orange-500" />
            <p className="text-xs font-medium text-orange-700">Pending</p>
          </div>
          <p className="mt-1 text-2xl font-semibold text-orange-900">
            {summary?.pending ??
              rows.filter((x) => x.status === "PENDING").length}
          </p>
        </div>
        <div className="rounded-xl border border-teal-200 bg-teal-50/50 px-5 py-4">
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-teal-500" />
            <p className="text-xs font-medium text-teal-700">Checked in</p>
          </div>
          <p className="mt-1 text-2xl font-semibold text-teal-900">
            {summary?.checked_in ??
              rows.filter((x) => x.status === "CHECKED_IN").length}
          </p>
        </div>
        <div className="rounded-xl border border-[#E7AE59]/30 bg-[#FDF6EB] px-5 py-4">
          <p className="text-xs font-medium text-[#8B6520]">Revenue</p>
          <p className="mt-1 text-2xl font-semibold text-[#8B6520]">
            ฿
            {(
              summary?.revenue ?? rows.reduce((a, b) => a + b.total_amount, 0)
            ).toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </p>
        </div>
      </div>

      {loadError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {loadError}
        </div>
      ) : null}

      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2">
          {[
            { key: "ALL", label: "All" },
            { key: "UPCOMING", label: "Upcoming" },
            { key: "IN_HOUSE", label: "In-house" },
            { key: "COMPLETED", label: "Completed" },
            { key: "CANCELLED", label: "Cancelled" },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key as typeof tab)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all ${
                tab === t.key
                  ? "bg-stone-900 text-white dark:bg-primary dark:text-primary-foreground"
                  : "bg-stone-100 text-stone-500 hover:bg-stone-200 hover:text-stone-700"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-stone-200 bg-stone-50/50 px-3 py-2 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-md border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm"
            placeholder="Search reservation code, guest, or unit"
          />
        </div>
        <div className="hidden h-8 w-px bg-stone-200 md:block" />
        <div className="flex flex-col gap-2 sm:flex-row">
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as typeof statusFilter)
            }
            className="w-full rounded-md border border-stone-200 bg-white px-3 py-2 text-sm sm:w-[160px]"
          >
            <option value="ALL">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="CHECKED_IN">Checked In</option>
            <option value="CHECKED_OUT">Checked Out</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="NO_SHOW">No Show</option>
          </select>
          <select
            value={sourceFilter}
            onChange={(e) =>
              setSourceFilter(e.target.value as typeof sourceFilter)
            }
            className="w-full rounded-md border border-stone-200 bg-white px-3 py-2 text-sm sm:w-[160px]"
          >
            <option value="ALL">All sources</option>
            <option value="DIRECT">Direct</option>
            <option value="ONLINE">Online</option>
            <option value="AGENT">Agent</option>
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
        <table className="w-full">
          <thead>
            <tr className="border-b border-stone-200 bg-stone-50">
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500">
                Reservation
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500">
                Guest
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500">
                Unit
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500">
                Check-in
              </th>
              <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-stone-500">
                Amount
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500">
                Source
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500">
                Status
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100" aria-busy={loading || undefined}>
            {loading ? (
              <TableSkeletonRows columnCount={8} rowCount={Math.min(Math.max(pageSize, 5), 10)} />
            ) : (
              paged.map((r) => (
                <tr
                  key={r.id}
                  aria-label={`Open booking ${r.reservation_code}`}
                  className="cursor-pointer transition-colors hover:bg-stone-100"
                  onClick={(e) => {
                    if (!(e.target instanceof HTMLElement)) return;
                    if (
                      e.target.closest(
                        "a, button, input, select, textarea, [role='button'], [role='menuitem']",
                      )
                    ) {
                      return;
                    }
                    navigate(`/bookings/customer-bookings/${r.id}`, {
                      state: { from: fromKey },
                    });
                  }}
                >
                  <td className="px-4 py-3">
                    <Link
                      to={`/bookings/customer-bookings/${r.id}`}
                      state={{ from: fromKey }}
                      className="font-mono text-sm font-medium text-stone-900 hover:text-[#D49A42]"
                    >
                      {r.reservation_code}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-sm text-stone-700">
                    {r.guest_name}
                  </td>
                  <td className="px-4 py-3 text-sm text-stone-700">
                    {r.unit_name}
                  </td>
                  <td className="px-4 py-3 text-sm text-stone-700">
                    {r.check_in_date}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="text-sm font-medium text-stone-900">
                      ฿{r.total_amount.toLocaleString()}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${sourceBadgeClass(r.source)}`}
                    >
                      {r.source.charAt(0) + r.source.slice(1).toLowerCase()}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(r.status)}`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${statusDotClass(r.status)}`}
                      />
                      {formatStatus(r.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      {r.status === "CONFIRMED" ? (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmAction({
                              id: r.id,
                              nextStatus: "CHECKED_IN",
                              title: "Check in reservation?",
                              description: `Mark ${r.reservation_code} as checked in.`,
                            })
                          }
                          className="rounded-md bg-teal-600 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-teal-700"
                        >
                          Check in
                        </button>
                      ) : null}
                      {r.status === "CHECKED_IN" ? (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmAction({
                              id: r.id,
                              nextStatus: "CHECKED_OUT",
                              title: "Check out reservation?",
                              description: `Mark ${r.reservation_code} as checked out.`,
                            })
                          }
                          className="rounded-md bg-stone-800 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-stone-900 dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90"
                        >
                          Check out
                        </button>
                      ) : null}
                      {r.status === "PENDING" || r.status === "CONFIRMED" ? (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmAction({
                              id: r.id,
                              nextStatus: "CANCELLED",
                              title: "Cancel reservation?",
                              description: `Cancel ${r.reservation_code}. This can be changed later if needed.`,
                              destructive: true,
                            })
                          }
                          className="rounded-md border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                        >
                          Cancel
                        </button>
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
          await quickStatus(confirmAction.id, confirmAction.nextStatus);
        }}
      />
    </div>
  );
}
