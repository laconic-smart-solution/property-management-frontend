import { useEffect, useState } from "react";
import { usePagination } from "@repo/hooks";
import { TableSkeletonRows } from "@repo/ui";
import { TablePagination } from "../components/TablePagination";
import { extractApiErrorMessage } from "../shared/api/extract-api-error-message";
import { bookingService } from "../shared/services/booking.service";
import type { Rate } from "../shared/types/booking.types";

export function RateManagementPage() {
  const [rows, setRows] = useState<Rate[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | Rate["rate_type"]>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | Rate["status"]>("ALL");
  const { page, pageSize, setPage, setPageSize } = usePagination({
    defaultPage: 1,
    defaultPageSize: 10,
  });
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void bookingService
      .listRates()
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
  const filtered = rows.filter((r) => {
    if (typeFilter !== "ALL" && r.rate_type !== typeFilter) return false;
    if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
    return `${r.rate_name} ${r.unit_name}`.toLowerCase().includes(query.toLowerCase());
  });
  const totalCount = filtered.length;
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setPage(1);
  }, [query, typeFilter, statusFilter, pageSize]);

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
      <div className="grid gap-2 rounded-xl border border-stone-200 bg-white p-3 md:grid-cols-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search rate or unit"
          className="rounded-md border border-stone-200 px-3 py-2 text-sm"
        />
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
          className="rounded-md border border-stone-200 px-3 py-2 text-sm"
        >
          <option value="ALL">All types</option>
          <option value="DAILY">Daily</option>
          <option value="WEEKLY">Weekly</option>
          <option value="MONTHLY">Monthly</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="rounded-md border border-stone-200 px-3 py-2 text-sm"
        >
          <option value="ALL">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>
      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
        <table className="w-full text-sm">
        <thead className="bg-stone-50 text-left text-stone-500">
          <tr><th className="px-3 py-2">Rate</th><th className="px-3 py-2">Unit</th><th className="px-3 py-2">Type</th><th className="px-3 py-2">Amount</th><th className="px-3 py-2">Effective</th><th className="px-3 py-2">Status</th></tr>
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
                No rates available.
              </td>
            </tr>
          ) : null}
          {!loading &&
            paged.map((r) => (
            <tr key={r.id} className="border-t border-stone-100 transition-colors hover:bg-stone-100">
              <td className="px-3 py-2">{r.rate_name}</td>
              <td className="px-3 py-2">{r.unit_name}</td>
              <td className="px-3 py-2">{r.rate_type}</td>
              <td className="px-3 py-2">฿{r.amount.toLocaleString()}</td>
              <td className="px-3 py-2">{r.effective_from} → {r.effective_to}</td>
              <td className="px-3 py-2">{r.status}</td>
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
