import { Navigate, useParams } from "react-router-dom";

/**
 * Legacy URLs under service-offer forwarded to the Contracts & agreements module
 * so sidebar + breadcrumbs stay on the contract context.
 */
export function RedirectLilyContractDetailToContractsModule() {
  const { contractId } = useParams<{ contractId: string }>();
  if (!contractId?.trim()) {
    return <Navigate to="/service-offer" replace />;
  }
  return <Navigate to={`/contracts/${contractId}`} replace />;
}
