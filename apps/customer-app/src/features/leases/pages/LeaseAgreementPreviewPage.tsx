import { Navigate, useParams } from "react-router-dom";
import { appHref } from "@customer-app/shared/lib/app-href";

import { parseLeaseContractRouteId } from "@customer-app/features/leases/lib/parse-lease-route-id";


export function LeaseAgreementPreviewPage() {  const { leaseId } = useParams();
  const contractId = parseLeaseContractRouteId(leaseId);
  if (leaseId != null && contractId == null)
    return <Navigate to={appHref("leases")} replace />;
  if (contractId == null)
    return <Navigate to={appHref("leases")} replace />;
  return <Navigate to={appHref(`leases/${contractId}`)} replace />;
}
