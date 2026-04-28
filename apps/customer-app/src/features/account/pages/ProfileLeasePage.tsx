import { Navigate } from "react-router-dom";

import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";

/** Legacy URL — leases live under `/:organizationCode/leases`. */
export function ProfileLeasePage() {
  const { orgHref } = useCustomerOrganization();
  return <Navigate to={orgHref("leases")} replace />;
}
