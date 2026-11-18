import { useMemo, useState } from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { Link, Navigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { prtyUnitService } from "@property-management/shared/services/prty-unit.service";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import { useCustomerRentalContract } from "@customer-app/shared/queries/customer-rental-contract.query";
import { customerRentalContractService } from "@customer-app/shared/services/customer-rental-contract.service";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";
import { UnitChatSidebar } from "@customer-app/features/messaging/components/UnitChatSidebar";

import {
  Button,
  RichTextAnswerDisplay,
  showToast,
  Skeleton,
} from "@repo/ui";
import { ArrowLeft, CalendarDays, FileDown, FileText, RefreshCw } from "lucide-react";
import {
  humanizeRentalBillingCycle,
  rentalContractLifecycleStatus,
  rentalContractLinkedUnitId,
  rentalContractListSubtitle,
  rentalContractListTitle,
  rentalContractPeriodLabel,
  rentalContractRentLabel,
  rentalContractStatusBadgeClass,
  rentalContractStatusLabel,
} from "../lib/rental-contract-view";

function parseRentalContractRouteId(raw: string | undefined): number | null {
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function RentalContractDetailPage() {  const { rentalContractId: rentalContractIdParam } = useParams();
  const contractId = parseRentalContractRouteId(rentalContractIdParam);
  const contractQ = useCustomerRentalContract(contractId ?? undefined);
  const [pdfLoading, setPdfLoading] = useState(false);

  const contract = contractQ.data;
  const unitId = contract ? rentalContractLinkedUnitId(contract) : null;
  const unitQ = useQuery({
    queryKey: customerKeys.explore.detail(String(unitId ?? "")),
    queryFn: () => prtyUnitService.getById(unitId!),
    enabled: unitId != null,
    staleTime: 60_000,
  });
  const labelOptions = useMemo(
    () => ({ unit: unitQ.data ?? null }),
    [unitQ.data],
  );
  const status = useMemo(
    () => (contract ? rentalContractLifecycleStatus(contract) : null),
    [contract],
  );

  if (contractId == null) {
    return <Navigate to={appHref("leases")} replace />;
  }

  if (contractQ.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    );
  }

  if (contractQ.isError || !contract) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" className="gap-2" asChild>
          <Link to={appHref("leases")}>
            <ArrowLeft className="size-4" aria-hidden />
            Back to contracts
          </Link>
        </Button>
        <p className="text-sm text-destructive">
          {contractQ.isError
            ? extractApiErrorMessage(contractQ.error)
            : "Rental contract not found."}
        </p>
      </div>
    );
  }

  const downloadPdf = async () => {
    if (contract.additionalFormId == null) {
      showToast.error({
        title: "No agreement PDF",
        description: "This rental contract has no additional form template attached.",
      });
      return;
    }
    setPdfLoading(true);
    try {
      const blob = await customerRentalContractService.getAdditionalFormPdfBlob(contract.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `rental-contract-${contract.id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      showToast.error({
        title: "Could not download PDF",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    } finally {
      setPdfLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" className="gap-2" asChild>
        <Link to={appHref("leases")}>
          <ArrowLeft className="size-4" aria-hidden />
          Back to contracts
        </Link>
      </Button>

      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight">
              {rentalContractListTitle(contract, labelOptions)}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {rentalContractListSubtitle(contract, labelOptions)}
            </p>
          </div>
          {status ? (
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${rentalContractStatusBadgeClass(status)}`}
            >
              {rentalContractStatusLabel(status)}
            </span>
          ) : null}
        </div>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="flex gap-3 rounded-xl border border-border/80 bg-muted/20 p-4">
            <CalendarDays className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden />
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Contract period
              </dt>
              <dd className="mt-1 text-sm font-medium text-foreground">
                {rentalContractPeriodLabel(contract)}
              </dd>
            </div>
          </div>
          <div className="flex gap-3 rounded-xl border border-border/80 bg-muted/20 p-4">
            <FileText className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden />
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Agreed payment
              </dt>
              <dd className="mt-1 text-sm font-medium text-foreground">
                {rentalContractRentLabel(contract)}
              </dd>
            </div>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Billing cycle
            </dt>
            <dd className="mt-1 text-sm text-foreground">
              {humanizeRentalBillingCycle(contract.billingCycle) || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Renewal
            </dt>
            <dd className="mt-1 flex items-center gap-1.5 text-sm text-foreground">
              <RefreshCw className="size-3.5 text-muted-foreground" aria-hidden />
              {contract.renew ? "Renewable" : "Non-renewable"}
            </dd>
          </div>
          {contract.invoiceDueDayOfMonth != null ? (
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Payment due day
              </dt>
              <dd className="mt-1 text-sm text-foreground">
                Day {contract.invoiceDueDayOfMonth} of each period
              </dd>
            </div>
          ) : null}
          {contract.cancellationNoticePeriod != null ? (
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Cancellation notice
              </dt>
              <dd className="mt-1 text-sm text-foreground">
                {contract.cancellationNoticePeriod} days
              </dd>
            </div>
          ) : null}
        </dl>

        {contract.organizationId != null ? (
          <div className="mt-6 flex flex-wrap gap-2">
            <UnitChatSidebar
              organizationId={contract.organizationId}
              triggerSize="sm"
              triggerClassName="gap-2"
            />
          </div>
        ) : null}

        {contract.additionalFormId != null ? (
          <div className="mt-6 flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-2"
              disabled={pdfLoading}
              onClick={() => void downloadPdf()}
            >
              <FileDown className="size-4" aria-hidden />
              {pdfLoading ? "Downloading…" : "Download agreement PDF"}
            </Button>
          </div>
        ) : null}
      </div>

      {(contract.additionalFormValues?.length ?? 0) > 0 ? (
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-foreground">Agreement details</h2>
          <dl className="mt-4 space-y-4">
            {contract.additionalFormValues!.map((row, idx) => (
              <div key={row.id ?? row.inputId ?? idx}>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {(row.fieldName ?? "Field").replace(/_/g, " ")}
                </dt>
                <dd className="mt-1 text-sm text-foreground">
                  <RichTextAnswerDisplay content={row.valueText ?? ""} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
    </div>
  );
}
