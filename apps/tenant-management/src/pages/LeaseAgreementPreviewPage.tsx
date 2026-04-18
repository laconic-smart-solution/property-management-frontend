import { Link, useParams } from "react-router-dom";
import { Button } from "@repo/ui";
import { ArrowLeft } from "lucide-react";
import {
  LeaseAgreementPreviewScreen,
  parseLeaseFormJsonForPdf,
} from "@repo/lease-pdf";
import { extractApiErrorMessage } from "@tenant-management/shared/api/extract-api-error-message";
import { parseRouteId } from "@tenant-management/lib/parse-route-id";
import { useTnntLeaseContract } from "@tenant-management/shared/queries/tnnt-lease-contract.query";
import type { TnntLeaseContractDto } from "@tenant-management/shared/types/tnnt-api.types";

function leasePdfDownloadName(contract: TnntLeaseContractDto): string {
  const id = contract.id;
  const num = contract.contractNumber?.trim();
  if (num) return `${num.replace(/[^\w.-]+/g, "_")}.pdf`;
  if (id != null) return `lease-contract-${id}.pdf`;
  return "lease-agreement.pdf";
}

export function LeaseAgreementPreviewPage() {
  const { contractId: contractIdParam = "" } = useParams();
  const contractId = parseRouteId(contractIdParam);
  const q = useTnntLeaseContract(contractId, {
    enabled: contractId != null,
  });
  const contract = q.data;
  const loading = q.isPending;
  const error = q.isError ? extractApiErrorMessage(q.error) : null;

  if (contractId === undefined) {
    return (
      <div className="rounded-lg border border-stone-200 bg-white p-8 text-center text-stone-600">
        Invalid contract id.{" "}
        <Link to="/tenants" className="font-medium text-primary hover:underline">
          Back to tenants
        </Link>
      </div>
    );
  }

  if (!loading && !error && contract == null) {
    return (
      <div className="rounded-lg border border-stone-200 bg-white p-8 text-center text-stone-600">
        Lease not found.{" "}
        <Link to="/tenants" className="font-medium text-primary hover:underline">
          Back to tenants
        </Link>
      </div>
    );
  }

  const pdfData =
    contract != null ? parseLeaseFormJsonForPdf(contract.formDataJson) : null;
  const downloadFileName =
    contract != null ? leasePdfDownloadName(contract) : "lease-agreement.pdf";

  const customerId = contract?.customerId;
  const backTo =
    customerId != null ? `/tenants/${customerId}` : "/tenants";

  return (
    <LeaseAgreementPreviewScreen
      data={pdfData}
      downloadFileName={downloadFileName}
      isLoading={loading}
      loadError={error}
      headerStart={
        <Button
          asChild
          variant="outline"
          size="sm"
          className="shrink-0 gap-1.5"
        >
          <Link to={backTo}>
            <ArrowLeft className="size-4" />
            Back
          </Link>
        </Button>
      }
    />
  );
}
