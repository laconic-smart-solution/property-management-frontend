import { Navigate, useParams } from "react-router-dom";

import { parseLeaseContractRouteId } from "@customer-app/features/leases/lib/parse-lease-route-id";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";

export function LeaseAgreementPreviewPage() {
  const { orgHref } = useCustomerOrganization();
  const { leaseId } = useParams();
  const contractId = parseLeaseContractRouteId(leaseId);
  if (leaseId != null && contractId == null)
    return <Navigate to={orgHref("leases")} replace />;
  if (contractId == null)
    return <Navigate to={orgHref("leases")} replace />;
  return <Navigate to={orgHref(`leases/${contractId}`)} replace />;
}
