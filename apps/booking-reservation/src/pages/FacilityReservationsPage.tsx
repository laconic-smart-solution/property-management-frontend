import { useEffect, useState } from "react";
import { usePagination } from "@repo/hooks";
import { ConfirmAlertModal, TableSkeletonRows } from "@repo/ui";
import { TablePagination } from "../components/TablePagination";
import { extractApiErrorMessage } from "../shared/api/extract-api-error-message";
import { bookingService } from "../shared/services/booking.service";
import type { FacilityReservation } from "../shared/types/booking.types";

export function FacilityReservationsPage() {
  const [rows, setRows] = useState<FacilityReservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const { page, pageSize, setPage, setPageSize } = usePagination({
    defaultPage: 1,
    defaultPageSize: 10,
  });
  const [confirmAction, setConfirmAction] = useState<{
    id: string;
    status: FacilityReservation["status"];
    title: string;
    description: string;
    destructive?: boolean;
  } | null>(null);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void bookingService
      .listFacilityReservations()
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
  }, []);

  async function act(id: string, status: FacilityReservation["status"]) {
    try {
      const updated = await bookingService.updateFacilityReservationStatus(id, status);
      if (!updated) return;
      setRows((prev) => prev.map((r) => (r.id === id ? updated : r)));
      setLoadError(null);
    } catch (e: unknown) {
      setLoadError(extractApiErrorMessage(e));
    }
  }

  const filtered = rows.filter((r) =>
    `${r.facility_name} ${r.reserved_by} ${r.purpose}`.toLowerCase().includes(query.toLowerCase()),
  );
  const totalCount = filtered.length;
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setPage(1);
  }, [query, pageSize]);

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    if (page > totalPages) setPage(totalPages);
  }, [totalCount, pageSize, page]);

  return (
    <div className="space-y-3">
      {loadError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {loadError}
        </div>
      ) : null}
      <div className="rounded-xl border border-stone-200 bg-white p-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search facility, reserved by, purpose"
          className="w-full rounded-md border border-stone-200 px-3 py-2 text-sm"
        />
      </div>
      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
        <table className="w-full text-sm">
        <thead className="bg-stone-50 text-left text-stone-500">
          <tr><th className="px-3 py-2">Facility</th><th className="px-3 py-2">Reserved by</th><th className="px-3 py-2">Date</th><th className="px-3 py-2">Time</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Actions</th></tr>
        </thead>
        <tbody aria-busy={loading || undefined}>
          {loading ? (
            <TableSkeletonRows
              columnCount={6}
              rowCount={Math.min(Math.max(pageSize, 5), 10)}
              tdClassName="px-3 py-2"
            />
          ) : null}
          {!loading && paged.length === 0 ? (
            <tr>
              <td className="px-3 py-10 text-center text-stone-500" colSpan={6}>
                No facility bookings available.
              </td>
            </tr>
          ) : null}
          {!loading &&
            paged.map((r) => (
            <tr key={r.id} className="border-t border-stone-100 transition-colors hover:bg-stone-100">
              <td className="px-3 py-2">{r.facility_name}</td>
              <td className="px-3 py-2">{r.reserved_by}</td>
              <td className="px-3 py-2">{r.reservation_date}</td>
              <td className="px-3 py-2">{r.start_time} - {r.end_time}</td>
              <td className="px-3 py-2">{r.status}</td>
              <td className="px-3 py-2">
                <div className="flex gap-1">
                  {r.status === "PENDING" ? (
                    <>
                      <button
                        type="button"
                        className="rounded-md bg-teal-600 px-2 py-1 text-xs text-white"
                        onClick={() =>
                          setConfirmAction({
                            id: r.id,
                            status: "APPROVED",
                            title: "Approve facility reservation?",
                            description: `Approve ${r.facility_name} booking for ${r.reserved_by}.`,
                          })
                        }
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        className="rounded-md border border-red-300 px-2 py-1 text-xs text-red-700"
                        onClick={() =>
                          setConfirmAction({
                            id: r.id,
                            status: "REJECTED",
                            title: "Reject facility reservation?",
                            description: `Reject ${r.facility_name} booking for ${r.reserved_by}.`,
                            destructive: true,
                          })
                        }
                      >
                        Reject
                      </button>
                    </>
                  ) : null}
                  {r.status === "APPROVED" ? (
                    <button
                      type="button"
                      className="rounded-md border border-stone-300 px-2 py-1 text-xs text-stone-700"
                      onClick={() =>
                        setConfirmAction({
                          id: r.id,
                          status: "CANCELLED",
                          title: "Cancel approved booking?",
                          description: `Cancel ${r.facility_name} booking for ${r.reserved_by}.`,
                          destructive: true,
                        })
                      }
                    >
                      Cancel
                    </button>
                  ) : null}
                </div>
              </td>
            </tr>
            ))}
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
          await act(confirmAction.id, confirmAction.status);
        }}
      />
    </div>
  );
}
