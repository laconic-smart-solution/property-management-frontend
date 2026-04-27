import {
  createContractApis,
  useServiceContractQuery,
  type ServiceContractDto,
} from "@repo/contract";
import { Button, ErrorState, Skeleton } from "@repo/ui";
import { ArrowLeft, FileText } from "lucide-react";
import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { PageHeader } from "@service-offer/components/PageHeader";
import { taxInvoiceNewSearchParams } from "@service-offer/features/contracts/tax-invoice-contract-link";

function parseId(param: string | undefined): number | undefined {
  if (param == null || param === "") return undefined;
  const n = Number(param);
  if (!Number.isFinite(n) || n < 1) return undefined;
  return n;
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-border py-3 last:border-b-0 sm:grid sm:grid-cols-[minmax(140px,200px)_1fr] sm:gap-4">
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-foreground sm:mt-0">{value}</dd>
    </div>
  );
}

function contractSummaryLines(c: ServiceContractDto): { label: string; value: string }[] {
  const lines: { label: string; value: string }[] = [
    { label: "Contract id", value: `#${c.id}` },
    { label: "Customer user id", value: String(c.customerUserId) },
    { label: "Entity type", value: c.entityType ?? "—" },
    { label: "Entity id", value: String(c.entityId) },
    { label: "Period", value: `${c.contractStartDate} → ${c.contractEndDate}` },
    { label: "Billing cycle", value: String(c.billingCycle) },
    { label: "Renewable", value: c.renew ? "Yes" : "No" },
    { label: "Cancellation notice (days)", value: String(c.cancellationNoticePeriod) },
    {
      label: "Additional form",
      value: c.additionalFormId != null ? `Form #${c.additionalFormId}` : "—",
    },
    ...(c.organizationId != null
      ? [{ label: "Organization id", value: String(c.organizationId) }]
      : []),
  ];
  if (c.createdAt?.trim()) {
    lines.push({ label: "Created at", value: c.createdAt });
  }
  if (c.updatedAt?.trim()) {
    lines.push({ label: "Updated at", value: c.updatedAt });
  }
  return lines;
}

export function ServiceOfferContractDetailPage() {
  const { serviceId: serviceIdParam, contractId: contractIdParam } = useParams<{
    serviceId: string;
    contractId: string;
  }>();
  const serviceOfferId = parseId(serviceIdParam);
  const contractId = parseId(contractIdParam);

  const apis = useMemo(() => createContractApis(), []);
  const contractQ = useServiceContractQuery(apis, contractId);

  if (serviceOfferId === undefined || contractId === undefined) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
        <PageHeader
          breadcrumbs={[
            { label: "Service offers", to: "/service-offer" },
            { label: "Invalid link" },
          ]}
          title="Invalid contract link"
        />
        <ErrorState variant="muted" title="Bad URL" description="Missing service or contract id.">
          <Button variant="outline" size="sm" asChild>
            <Link to="/service-offer">Back to list</Link>
          </Button>
        </ErrorState>
      </div>
    );
  }

  const taxParams = contractQ.data
    ? taxInvoiceNewSearchParams(contractQ.data, serviceOfferId)
    : "";

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
      <PageHeader
        breadcrumbs={[
          { label: "Service offers", to: "/service-offer" },
          { label: "Service", to: `/service-offer/${serviceOfferId}` },
          { label: `Contract #${contractId}` },
        ]}
        title={`Contract #${contractId}`}
        description="Read-only Lily service contract. Use Billing to create a tax invoice when the entity type is supported."
      />

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" className="gap-1.5" asChild>
          <Link to={`/service-offer/${serviceOfferId}`}>
            <ArrowLeft className="size-3.5" aria-hidden />
            Back to service
          </Link>
        </Button>
        {contractQ.data ? (
          <Button size="sm" className="gap-1.5" asChild>
            <Link to={`/billing/tax-invoice/new?${taxParams}`}>
              <FileText className="size-3.5" aria-hidden />
              Tax invoice
            </Link>
          </Button>
        ) : null}
      </div>

      {contractQ.isLoading ? (
        <div className="space-y-3 rounded-lg border border-border bg-background p-4">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      ) : contractQ.isError ? (
        <ErrorState
          variant="muted"
          title="Could not load contract"
          description={contractQ.error instanceof Error ? contractQ.error.message : "Unknown error."}
        >
          <Button variant="outline" size="sm" onClick={() => void contractQ.refetch()}>
            Retry
          </Button>
        </ErrorState>
      ) : contractQ.data ? (
        <dl className="rounded-lg border border-border bg-background px-4 shadow-sm sm:px-6">
          {contractSummaryLines(contractQ.data).map((row) => (
            <MetaRow key={row.label} label={row.label} value={row.value} />
          ))}
        </dl>
      ) : null}
    </div>
  );
}
