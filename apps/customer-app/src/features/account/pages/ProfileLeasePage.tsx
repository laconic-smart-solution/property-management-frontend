import { Navigate } from "react-router-dom";

/** Legacy URL — leases live under `/leases`. */
export function ProfileLeasePage() {
  return <Navigate to="/leases" replace />;
}
