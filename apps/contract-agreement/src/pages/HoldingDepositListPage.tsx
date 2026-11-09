import { RequireAnyPermission, usePermissionAuthorization } from "@repo/admin-access";
import { usePagination } from "@repo/hooks";
import { Button, EmptyState, Input, TableSkeletonRows } from "@repo/ui";
import { Plus, RefreshCw } from "lucide-react";
import { Suspense, lazy, useMemo, useState } from "react";
import { PageHeader } from "@contract-agreement/components/PageHeader";
import { holdingDepositPermissionCodesFor } from "@contract-agreement/lib/holding-deposit-permissions";
import { useHoldingDepositPage } from "@contract-agreement/shared/queries/holding-deposit.query";
import type { HoldingDepositAgreementStatus } from "@contract-agreement/shared/types/holding-deposit.types";

const HoldingDepositDetailDialog = lazy(async () => {
  const m = await import(
    "@contract-agreement/features/holding-deposit/HoldingDepositDetailDialog"
  );
  return { default: m.HoldingDepositDetailDialog };
});

const HoldingDepositFormDialog = lazy(async () => {
  const m = await import(
    "@contract-agreement/features/holding-deposit/HoldingDepositFormDialog"
  );
  return { default: m.HoldingDepositFormDialog };
});

function formatDate(iso: string | null | undefined): string {
  if (!iso?.trim()) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString();
}

function statusClass(status: HoldingDepositAgreementStatus | null | undefined): string {
  switch (status) {
    case "DRAFT":
      return "bg-stone-100 text-stone-700";
    case "ACTIVE":
      return "bg-blue-100 text-blue-700";
    case "SIGNED":
      return "bg-emerald-100 text-emerald-700";
    case "FORFEITED":
      return "bg-amber-100 text-amber-700";
    case "CANCELLED":
      return "bg-rose-100 text-rose-700";
    default:
      return "bg-stone-100 text-stone-600";
  }
}

export function HoldingDepositListPage() {
  const { hasSomePermission, isLoading: permsLoading } = usePermissionAuthorization();
  const canOpenDetail =
    !permsLoading && hasSomePermission(holdingDepositPermissionCodesFor("read"));
  const { page, pageSize, setPage, setPageSize } = usePagination({
    defaultPage: 1,
    defaultPageSize: 10,
    maxPageSize: 500,
  });

  const [documentRef, setDocumentRef] = useState("");
  const [status, setStatus] = useState<"" | HoldingDepositAgreementStatus>("");
  const [viewingId, setViewingId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const filter = useMemo(
    () => ({
      ...(documentRef.trim() ? { documentRef: documentRef.trim() } : {}),
      ...(status ? { status } : {}),
    }),
    [documentRef, status],
  );

  const pageRequest = useMemo(
    () => ({
      pageNumber: page,
      pageSize,
      sortBy: "updatedAt",
      sortOrder: "DESC" as const,
      filter,
    }),
    [page, pageSize, filter],
  );

  const listQ = useHoldingDepositPage(pageRequest);
  const rows = listQ.data?.items ?? [];
  const totalPages = Math.max(1, Number(listQ.data?.meta?.totalPages ?? 1));
  const totalCount = Number(listQ.data?.meta?.totalElements ?? rows.length);

  return (
    <div className="space-y-8">
      <PageHeader
        breadcrumbs={[{ label: "Holding deposit agreements" }]}
        title="Holding deposit agreements"
        description="Create and manage holding deposits with draft lifecycle, legal snapshots, and extension addendums."
        actions={
          <RequireAnyPermission codes={holdingDepositPermissionCodesFor("create")}>
            <Button type="button" className="gap-2 px-5" onClick={() => setCreating(true)}>
              <Plus className="size-4" />
              New
            </Button>
          </RequireAnyPermission>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="max-w-xs flex-1">
          <label className="mb-1 block text-sm text-muted-foreground" htmlFor="hda-ref-filter">
            Document ref
          </label>
          <Input
            id="hda-ref-filter"
            value={documentRef}
            onChange={(e) => {
              setDocumentRef(e.target.value);
              setPage(1);
            }}
            placeholder="HDA-2026-0001"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm text-muted-foreground" htmlFor="hda-status-filter">
            Status
          </label>
          <select
            id="hda-status-filter"
            className="h-10 rounded-md border border-stone-200 bg-white px-3 text-sm"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as "" | HoldingDepositAgreementStatus);
              setPage(1);
            }}
          >
            <option value="">All</option>
            <option value="DRAFT">Draft</option>
            <option value="ACTIVE">Active</option>
            <option value="SIGNED">Signed</option>
            <option value="FORFEITED">Forfeited</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1.5"
          disabled={listQ.isFetching}
          onClick={() => void listQ.refetch()}
        >
          <RefreshCw className={`size-3.5 ${listQ.isFetching ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {listQ.isError ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm">
          <p className="font-medium text-destructive">Could not load holding deposit agreements.</p>
          <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => void listQ.refetch()}>
            Try again
          </Button>
        </div>
      ) : !listQ.isLoading && rows.length === 0 ? (
        <EmptyState title="No holding deposit agreements" description="Create one to start drafting legal terms and hold windows." />
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white shadow-sm">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead className="border-b border-stone-200 bg-stone-50/80">
                <tr>
                  <th className="px-3 py-2 font-medium">Ref</th>
                  <th className="px-3 py-2 font-medium">Customer</th>
                  <th className="px-3 py-2 font-medium">Unit</th>
                  <th className="px-3 py-2 font-medium">Hold period</th>
                  <th className="px-3 py-2 font-medium">Deposit</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium">Updated</th>
                </tr>
              </thead>
              <tbody aria-busy={listQ.isLoading || undefined}>
                {listQ.isLoading ? (
                  <TableSkeletonRows
                    columnCount={7}
                    rowCount={Math.min(Math.max(pageSize, 5), 10)}
                    tdClassName="px-3 py-2"
                  />
                ) : (
                  rows.map((row) => (
                  <tr
                    key={row.id}
                    className={`border-b border-stone-100 transition-colors last:border-0 ${
                      canOpenDetail ? "cursor-pointer hover:bg-stone-100" : ""
                    }`}
                    onClick={
                      canOpenDetail
                        ? () => setViewingId(row.id)
                        : undefined
                    }
                  >
                    <td className="px-3 py-2 font-mono text-xs">{row.documentRef || `HDA-${row.id}`}</td>
                    <td className="px-3 py-2">{row.customerFullName || (row.customerUserId ? `User #${row.customerUserId}` : "—")}</td>
                    <td className="px-3 py-2">{row.unitName || "—"}</td>
                    <td className="px-3 py-2 text-xs text-muted-foreground">
                      {formatDate(row.holdStartDate)} → {formatDate(row.holdEndDate)}
                    </td>
                    <td className="px-3 py-2 text-xs">{row.depositAmount != null ? Number(row.depositAmount).toLocaleString() : "—"}</td>
                    <td className="px-3 py-2">
                      <span className={`inline-flex rounded px-2 py-1 text-xs font-medium ${statusClass(row.status ?? null)}`}>
                        {row.status ?? "—"}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-xs text-muted-foreground">{formatDate(row.updatedAt)}</td>
                  </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              Page {page} of {totalPages}
              {totalCount > 0 ? ` · ${totalCount} total` : null}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="hda-page-size" className="text-sm text-muted-foreground">
                Rows
              </label>
              <select
                id="hda-page-size"
                className="h-9 rounded-md border border-stone-200 bg-white px-2 text-sm"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
              >
                {[10, 20, 50].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
              <Button type="button" variant="outline" size="sm" disabled={page <= 1 || listQ.isFetching} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <Button type="button" variant="outline" size="sm" disabled={page >= totalPages || listQ.isFetching} onClick={() => setPage(page + 1)}>
                Next
              </Button>
            </div>
          </div>
        </div>
      )}

      {creating ? (
        <Suspense fallback={null}>
          <HoldingDepositFormDialog
            open
            onOpenChange={(open) => {
              if (!open) setCreating(false);
            }}
            onSaved={(id) => {
              void listQ.refetch();
              setViewingId(id);
            }}
          />
        </Suspense>
      ) : null}

      {editingId != null ? (
        <Suspense fallback={null}>
          <HoldingDepositFormDialog
            open
            agreementId={editingId}
            onOpenChange={(open) => {
              if (!open) setEditingId(null);
            }}
            onSaved={(id) => {
              void listQ.refetch();
              setViewingId(id);
            }}
          />
        </Suspense>
      ) : null}

      {viewingId != null ? (
        <Suspense fallback={null}>
          <HoldingDepositDetailDialog
            open
            agreementId={viewingId}
            onOpenChange={(open) => {
              if (!open) setViewingId(null);
            }}
            onEdit={(id) => {
              setViewingId(null);
              setEditingId(id);
            }}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
