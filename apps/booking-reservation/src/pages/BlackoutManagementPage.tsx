import { useEffect, useState } from "react";
import { usePagination } from "@repo/hooks";
import { TableSkeletonRows } from "@repo/ui";
import { TablePagination } from "../components/TablePagination";
import { extractApiErrorMessage } from "../shared/api/extract-api-error-message";
import { bookingService } from "../shared/services/booking.service";
import type { Blackout } from "../shared/types/booking.types";

export function BlackoutManagementPage() {
  const [rows, setRows] = useState<Blackout[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const { page, pageSize, setPage, setPageSize } = usePagination({
    defaultPage: 1,
    defaultPageSize: 10,
  });
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void bookingService
      .listBlackouts()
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
  const filtered = rows.filter((r) =>
    `${r.unit_name} ${r.reason} ${r.created_by}`.toLowerCase().includes(query.toLowerCase()),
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
  const duration = (start: string, end: string) =>
    Math.max(1, Math.round((new Date(end).getTime() - new Date(start).getTime()) / 86400000) + 1);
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
          placeholder="Search unit, reason, creator"
          className="w-full rounded-md border border-stone-200 px-3 py-2 text-sm"
        />
      </div>
      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
        <table className="w-full text-sm">
        <thead className="bg-stone-50 text-left text-stone-500">
          <tr><th className="px-3 py-2">Unit</th><th className="px-3 py-2">Start</th><th className="px-3 py-2">End</th><th className="px-3 py-2">Duration</th><th className="px-3 py-2">Reason</th><th className="px-3 py-2">Created by</th></tr>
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
                No blackout dates available.
              </td>
            </tr>
          ) : null}
          {!loading &&
            paged.map((r) => (
            <tr key={r.id} className="border-t border-stone-100 transition-colors hover:bg-stone-100">
              <td className="px-3 py-2">{r.unit_name}</td>
              <td className="px-3 py-2">{r.start_date}</td>
              <td className="px-3 py-2">{r.end_date}</td>
              <td className="px-3 py-2">{duration(r.start_date, r.end_date)} days</td>
              <td className="px-3 py-2">{r.reason}</td>
              <td className="px-3 py-2">{r.created_by}</td>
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
    </div>
  );
}
