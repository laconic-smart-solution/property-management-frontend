import { Navigate } from "react-router-dom";
import { appHref } from "@customer-app/shared/lib/app-href";



/** Legacy URL — leases live under `/leases`. */
export function ProfileLeasePage() {  return <Navigate to={appHref("leases")} replace />;
}
