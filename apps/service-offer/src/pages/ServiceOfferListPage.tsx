import { useDebounce, usePagination, useUrlQueryParam } from "@repo/hooks";
import { Button, ConfirmAlertModal, EmptyState, Input } from "@repo/ui";
import { Plus, RefreshCw, Search } from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { PageHeader } from "@service-offer/components/PageHeader";
import { COMPANY_SERVICES_MODULE_LABEL } from "@service-offer/lib/company-services-label";
import { ServiceOffersPagedTable } from "@service-offer/features/service-offer/components/ServiceOffersPagedTable";
import { buildServiceOfferListFilter } from "@service-offer/shared/lib/svo-offer-list-filter";
import {
  useSvoDeleteServiceOffer,
  useSvoServiceOffersPage,
} from "@service-offer/shared/queries/svo-service-offer.query";
import type { SvoServiceOffer } from "@service-offer/shared/types/svo-api.types";
import type { LilySvoStatus } from "@service-offer/shared/api/svo-lily-api";

const ServiceOfferDetailDialog = lazy(async () => {
  const m = await import(
    "@service-offer/features/service-offer/components/ServiceOfferDetailDialog"
  );
  return { default: m.ServiceOfferDetailDialog };
});

const ServiceOfferFormDialog = lazy(async () => {
  const m = await import(
    "@service-offer/features/service-offer/components/ServiceOfferFormDialog"
  );
  return { default: m.ServiceOfferFormDialog };
});

const ServiceOfferDocumentsDrawer = lazy(async () => {
  const m = await import(
    "@service-offer/features/service-offer/components/ServiceOfferDocumentsDrawer"
  );
  return { default: m.ServiceOfferDocumentsDrawer };
});

type ViewingState = { serviceId: string };
type FormMount = { editing: SvoServiceOffer | null };
type DocumentsMount = { serviceId: number; serviceName: string };

function parseServiceOfferNumericId(id: string): number | null {
  const n = Number(id);
  if (!Number.isFinite(n) || n < 1) return null;
  return n;
}

export function ServiceOfferListPage() {
  const { page, pageSize, setPage, setPageSize } = usePagination({
    defaultPage: 1,
    defaultPageSize: 10,
    maxPageSize: 500,
  });

  const [searchQ, setSearchQ] = useUrlQueryParam("q", "", { resetParamsOnChange: ["page"] });
  const debouncedSearch = useDebounce(searchQ, 400);
  const [statusFilter, setStatusFilter] = useState<"all" | LilySvoStatus>("all");

  const [viewing, setViewing] = useState<ViewingState | null>(null);
  const [formMount, setFormMount] = useState<FormMount | null>(null);
  const [documents, setDocuments] = useState<DocumentsMount | null>(null);
  const [deleting, setDeleting] = useState<SvoServiceOffer | null>(null);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, setPage]);

  const pageRequest = useMemo(
    () => ({
      pageNumber: page,
      pageSize,
      sortBy: "updatedAt",
      sortOrder: "DESC" as const,
      filter: buildServiceOfferListFilter(debouncedSearch, statusFilter),
    }),
    [page, pageSize, debouncedSearch, statusFilter],
  );

  const listQ = useSvoServiceOffersPage(pageRequest);
  const deleteMut = useSvoDeleteServiceOffer();

  const rows = listQ.data?.items ?? [];
  const meta = listQ.data?.meta;
  const totalPages = Math.max(1, Number(meta?.totalPages ?? 1));
  const totalCount = Number(meta?.totalElements ?? rows.length);

  return (
    <div className="space-y-8">
      <PageHeader
        title={COMPANY_SERVICES_MODULE_LABEL}
        description="Create and maintain sellable services, pricing, and agreement templates. Data is stored in the Lily services API."
        actions={
          <Button
            type="button"
            className="gap-2"
            onClick={() => setFormMount({ editing: null })}
          >
            <Plus className="size-4" />
            Add service
          </Button>
        }
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder="Search by name or code"
            className="pl-9"
            aria-label="Filter services"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="svo-status-filter" className="text-sm text-muted-foreground">
            Status
          </label>
          <select
            id="svo-status-filter"
            className="h-10 rounded-md border border-stone-200 bg-white px-3 text-sm shadow-sm"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "all" | LilySvoStatus)}
          >
            <option value="all">All</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            disabled={listQ.isFetching}
            onClick={() => void listQ.refetch()}
            aria-label="Reload services from API"
          >
            <RefreshCw className={`size-3.5 ${listQ.isFetching ? "animate-spin" : ""}`} aria-hidden />
            Refresh
          </Button>
        </div>
      </div>

      {listQ.isError ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm">
          <p className="font-medium text-destructive">Could not load services.</p>
          <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => void listQ.refetch()}>
            Try again
          </Button>
        </div>
      ) : listQ.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading services…</p>
      ) : (
        <ServiceOffersPagedTable
          rows={rows}
          pageNumber={page}
          pageSize={pageSize}
          totalPages={totalPages}
          totalCount={totalCount}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          isLoading={listQ.isFetching}
          empty={
            <EmptyState
              title={debouncedSearch.trim() || statusFilter !== "all" ? "No matching services" : "No services yet"}
              description={
                debouncedSearch.trim() || statusFilter !== "all"
                  ? "Try different search text or status—or clear filters."
                  : "Add a service to see it in the catalog."
              }
            />
          }
          onView={(s) => setViewing({ serviceId: s.id })}
          onEdit={(s) => setFormMount({ editing: s })}
          onViewDocuments={(s) => {
            const numericId = parseServiceOfferNumericId(s.id);
            if (numericId == null) return;
            setDocuments({ serviceId: numericId, serviceName: s.serviceName });
          }}
          onDelete={(s) => setDeleting(s)}
        />
      )}

      {viewing ? (
        <Suspense fallback={null}>
          <ServiceOfferDetailDialog
            open
            serviceId={viewing.serviceId}
            onOpenChange={(open) => {
              if (!open) setViewing(null);
            }}
            onEdit={() => {
              const row = rows.find((r) => r.id === viewing.serviceId);
              if (row) setFormMount({ editing: row });
              setViewing(null);
            }}
          />
        </Suspense>
      ) : null}

      {formMount ? (
        <Suspense fallback={null}>
          <ServiceOfferFormDialog
            open
            editing={formMount.editing}
            onOpenChange={(open) => {
              if (!open) setFormMount(null);
            }}
          />
        </Suspense>
      ) : null}

      {documents ? (
        <Suspense fallback={null}>
          <ServiceOfferDocumentsDrawer
            open
            serviceId={documents.serviceId}
            serviceName={documents.serviceName}
            onOpenChange={(open) => {
              if (!open) setDocuments(null);
            }}
          />
        </Suspense>
      ) : null}

      {deleting ? (
        <ConfirmAlertModal
          open
          onOpenChange={(o) => {
            if (!o) setDeleting(null);
          }}
          title="Delete this service?"
          description={`“${deleting.serviceName}” will be soft-deleted in the system.`}
          destructive
          confirmLabel="Delete"
          pending={deleteMut.isPending}
          onConfirm={async () => {
            await deleteMut.mutateAsync(deleting.id);
            setDeleting(null);
          }}
        />
      ) : null}
    </div>
  );
}
