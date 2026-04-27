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
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th className="px-4 py-3 font-semibold">#</th>
            <th className="px-4 py-3 font-semibold">Customer</th>
            <th className="px-4 py-3 font-semibold">Period</th>
            <th className="px-4 py-3 font-semibold">Billing</th>
            <th className="px-4 py-3 font-semibold">Renew</th>
            <th className="px-4 py-3 font-semibold">Notice (days)</th>
            <th className="px-4 py-3 font-semibold">Additional form</th>
            <th className="px-4 py-3 text-right font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody>
          {items.map((c) => (
            <tr key={c.id} className="border-b">
              <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted-foreground">
                #{c.id}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                Customer user {c.customerUserId}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-foreground">
                {c.contractStartDate} → {c.contractEndDate}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-foreground">{c.billingCycle}</td>
              <td className="whitespace-nowrap px-4 py-3 text-foreground">
                {c.renew ? "Yes" : "No"}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-foreground">
                {c.cancellationNoticePeriod}
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                {c.additionalFormId != null ? (
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                    <FileText className="size-3.5 text-muted-foreground" aria-hidden />
                    Form #{c.additionalFormId}
                  </span>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right">
                <Button variant="outline" size="sm" asChild>
                  <Link
                    to={`/billing/tax-invoice/new?${new URLSearchParams({
                      entityType: "SERVICE_OFFER",
                      entityId: String(c.entityId),
                    }).toString()}`}
                  >
                    <FileText className="size-3.5" />
                    Tax invoice
                  </Link>
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
