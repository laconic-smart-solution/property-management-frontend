import { Link, Navigate, useParams } from "react-router-dom";
import { Button } from "@repo/ui";
import { ArrowLeft } from "lucide-react";
import {
  LeaseAgreementPreviewScreen,
  parseLeaseFormJsonForPdf,
} from "@repo/lease-pdf";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import { isInactiveCustomerLeaseStatus } from "@customer-app/features/leases/lib/customer-lease-visibility";
import { parseLeaseContractRouteId } from "@customer-app/features/leases/lib/parse-lease-route-id";
import { leaseListTitle } from "@customer-app/features/leases/lib/lease-contract-view";
import { useCustomerLeaseContract } from "@customer-app/shared/queries/customer-lease-contract.query";

function leasePdfDownloadName(
  contractNumber: string | undefined,
  fallbackId: number | undefined,
) {
  const num = contractNumber?.trim();
  if (num) return `${num.replace(/[^\w.-]+/g, "_")}.pdf`;
  if (fallbackId != null) return `lease-contract-${fallbackId}.pdf`;
  return "lease-agreement.pdf";
}

export function LeaseAgreementPreviewPage() {
  const { leaseId } = useParams();
  const contractId = parseLeaseContractRouteId(leaseId);
  const q = useCustomerLeaseContract(contractId);
  const contract = q.data;
  const loading = q.isPending;
  const error = q.isError ? extractApiErrorMessage(q.error) : null;
  const idStr = contractId != null ? String(contractId) : "";

  if (leaseId != null && contractId == null) {
    return <Navigate to="/leases" replace />;
  }

  if (!loading && !error && contract == null && contractId != null) {
    return <Navigate to="/leases" replace />;
  }

  if (
    !loading &&
    !error &&
    contract != null &&
    isInactiveCustomerLeaseStatus(contract.status)
  ) {
    return <Navigate to="/leases" replace />;
  }

  const pdfData =
    contract != null ? parseLeaseFormJsonForPdf(contract.formDataJson) : null;
  const downloadFileName = leasePdfDownloadName(
    contract?.contractNumber,
    contract?.id ?? contractId ?? undefined,
  );

  return (
    <LeaseAgreementPreviewScreen
      data={pdfData}
      downloadFileName={downloadFileName}
      isLoading={loading}
      loadError={error}
      headerStart={
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="-ml-2 h-9 shrink-0 gap-1.5 px-2 text-muted-foreground hover:text-foreground"
        >
          <Link to={`/leases/${idStr}`}>
            <ArrowLeft className="size-4" />
            {contract ? leaseListTitle(contract) : "Lease"}
          </Link>
        </Button>
      }
    />
  );
}
