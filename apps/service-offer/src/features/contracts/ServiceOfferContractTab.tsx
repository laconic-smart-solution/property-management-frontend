import {
  createContractApis,
  useServiceContractsPageableQuery,
  type ServiceContractDto,
  type ServiceContractPageRequest,
} from "@repo/contract";
import { Button } from "@repo/ui";
import { FileText, Loader2, Plus, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { SvoPaginationBar } from "@service-offer/features/service-offer/components/SvoPaginationBar";

export function ServiceOfferContractTab({ serviceOfferId }: { serviceOfferId: number }) {
  const apis = useMemo(() => createContractApis(), []);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const pageRequest = useMemo<ServiceContractPageRequest>(
    () => ({
      pageNumber,
      pageSize,
      sortBy: "updatedAt",
      sortOrder: "DESC",
      filter: {
        entityType: "SERVICE_OFFER",
        entityId: serviceOfferId,
      },
    }),
    [pageNumber, pageSize, serviceOfferId],
  );

  const contractsQ = useServiceContractsPageableQuery(apis, pageRequest);

  const meta = contractsQ.data?.meta;
  const items = contractsQ.data?.items ?? [];
  const totalElements = meta?.totalElements ?? 0;
  const totalPages =
    meta?.totalPages ??
    Math.max(1, Math.ceil(totalElements / Math.max(pageSize, 1)));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">Contracts for this service</h3>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" className="gap-1.5" asChild>
            <Link to={`/service-offer/${serviceOfferId}/contracts/new`}>
              <Plus className="size-3.5" aria-hidden />
              New contract
            </Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            disabled={contractsQ.isFetching}
            onClick={() => void contractsQ.refetch()}
          >
            <RefreshCw
              className={`size-3.5 ${contractsQ.isFetching ? "animate-spin" : ""}`}
              aria-hidden
            />
            Refresh
          </Button>
        </div>
      </div>

      {contractsQ.isLoading ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          Loading contracts…
        </p>
      ) : contractsQ.isError ? (
        <p className="text-sm text-destructive">
          Could not load contracts.{" "}
          <button
            type="button"
            className="font-medium underline"
            onClick={() => void contractsQ.refetch()}
          >
            Try again
          </button>
        </p>
      ) : items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border bg-muted/30 px-4 py-6 text-sm text-muted-foreground">
          No service contracts linked to this offer yet.{" "}
          <Link
            to={`/service-offer/${serviceOfferId}/contracts/new`}
            className="font-medium text-primary underline"
          >
            Create one
          </Link>
          .
        </p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-background shadow-sm">
          <ContractRows items={items} />
          <SvoPaginationBar
            pageNumber={pageNumber}
            pageSize={pageSize}
            totalPages={totalPages}
            totalCount={totalElements}
            onPageChange={(p) => setPageNumber(p)}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPageNumber(1);
            }}
            isLoading={contractsQ.isFetching}
          />
        </div>
      )}
    </div>
  );
}

function ContractRows({ items }: { items: ServiceContractDto[] }) {
  return (
    <ul className="divide-y divide-border">
      {items.map((c) => (
        <li key={c.id} className="bg-background px-4 py-3 text-sm shadow-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-mono text-xs text-muted-foreground">#{c.id}</span>
            <span className="text-xs text-muted-foreground">Customer user {c.customerUserId}</span>
          </div>
          <dl className="mt-2 grid gap-1 sm:grid-cols-2">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Period</dt>
              <dd className="text-foreground">
                {c.contractStartDate} → {c.contractEndDate}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Billing</dt>
              <dd className="text-foreground">{c.billingCycle}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Renew</dt>
              <dd className="text-foreground">{c.renew ? "Yes" : "No"}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Notice (days)
              </dt>
              <dd className="text-foreground">{c.cancellationNoticePeriod}</dd>
            </div>
            {c.additionalFormId != null ? (
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                  Additional form template
                </dt>
                <dd className="flex items-center gap-1.5 font-medium text-foreground">
                  <FileText className="size-3.5 text-muted-foreground" aria-hidden />
                  Form #{c.additionalFormId}
                </dd>
              </div>
            ) : null}
          </dl>
        </li>
      ))}
    </ul>
  );
}
