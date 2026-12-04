import { useMemo, useState } from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { Link, Navigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { prtyUnitService } from "@property-management/shared/services/prty-unit.service";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import { useCustomerRentalContract } from "@customer-app/shared/queries/customer-rental-contract.query";
import { customerRentalContractService } from "@customer-app/shared/services/customer-rental-contract.service";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";
import { Button, RichTextAnswerDisplay, showToast, Skeleton } from "@repo/ui";
import { Banknote, CalendarDays, FileDown, FileText } from "lucide-react";
import {
  ContractBackLink,
  ContractDetailHeader,
  ContractSection,
  DetailRow,
} from "../components/contract-detail-ui";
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

export function RentalContractDetailPage() {
  const { rentalContractId: rentalContractIdParam } = useParams();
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
      <div className="mx-auto max-w-5xl space-y-4">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (contractQ.isError || !contract) {
    return (
      <div className="mx-auto max-w-5xl">
        <ContractBackLink />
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

  const formRows = contract.additionalFormValues ?? [];

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-10">
      <div>
        <ContractBackLink />
        <ContractDetailHeader
          eyebrow="Your rental contract"
          title={rentalContractListTitle(contract, labelOptions)}
          subtitle={rentalContractListSubtitle(contract, labelOptions)}
          statusLabel={status ? rentalContractStatusLabel(status) : null}
          statusClassName={status ? rentalContractStatusBadgeClass(status) : undefined}
          actions={
            <>
              {contract.organizationId != null ? (
                <Button asChild variant="outline" size="sm" className="gap-2 shadow-sm">
                  <Link to={appHref(`messages?org=${contract.organizationId}`)}>Chat</Link>
                </Button>
              ) : null}
              {contract.additionalFormId != null ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-2 shadow-sm"
                  disabled={pdfLoading}
                  onClick={() => void downloadPdf()}
                >
                  <FileDown className="size-4 shrink-0" aria-hidden />
                  {pdfLoading ? "Preparing…" : "Download PDF"}
                </Button>
              ) : null}
            </>
          }
        />
      </div>

      <ContractSection
        icon={FileText}
        title="Key terms"
        description="Summary of dates and how billing works for this contract."
      >
        <div className="mt-6 grid gap-8 lg:grid-cols-2">
          <div className="flex gap-3">
            <CalendarDays className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
            <div className="min-w-0 flex-1 space-y-3">
              <DetailRow label="Contract period" value={rentalContractPeriodLabel(contract)} />
              <DetailRow
                label="Renewal"
                value={contract.renew ? "Renewable" : "Non-renewable"}
              />
              {contract.cancellationNoticePeriod != null ? (
                <DetailRow
                  label="Notice period"
                  value={`${contract.cancellationNoticePeriod} days`}
                />
              ) : null}
            </div>
          </div>
          <div className="flex gap-3 lg:border-l lg:border-border lg:pl-8">
            <Banknote className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
            <div className="min-w-0 flex-1 space-y-3">
              <DetailRow
                label="Agreed payment"
                value={
                  <span className="text-base font-semibold tabular-nums text-foreground">
                    {rentalContractRentLabel(contract)}
                  </span>
                }
              />
              <DetailRow
                label="Billing cycle"
                value={humanizeRentalBillingCycle(contract.billingCycle) || "—"}
              />
              {contract.invoiceDueDayOfMonth != null ? (
                <DetailRow
                  label="Payment due"
                  value={`Day ${contract.invoiceDueDayOfMonth} of each period`}
                />
              ) : null}
            </div>
          </div>
        </div>
      </ContractSection>

      {formRows.length > 0 ? (
        <ContractSection
          icon={FileText}
          title="Agreement details"
          description="Information your provider recorded on this agreement."
        >
          <ul className="mt-6 space-y-4">
            {formRows.map((row, idx) => (
              <li
                key={row.id ?? row.inputId ?? idx}
                className="rounded-xl border border-border/90 bg-muted/10 p-4"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {(row.fieldName ?? "Field").replace(/_/g, " ")}
                </p>
                <div className="mt-3 min-w-0 text-sm text-foreground">
                  <RichTextAnswerDisplay content={row.valueText ?? ""} />
                </div>
              </li>
            ))}
          </ul>
        </ContractSection>
      ) : null}
    </div>
  );
}
