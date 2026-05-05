import { Navigate, useParams } from "react-router-dom";

/** Old URL: `/service-offer/:serviceId/contracts/new` → contract creation now lives under Contract Agreement. */
export function RedirectToContractsNewPage() {
  const { serviceId } = useParams<{ serviceId: string }>();
  const n = serviceId ? Number(serviceId) : NaN;
  const qs =
    Number.isFinite(n) && n > 0 ? `?serviceId=${encodeURIComponent(String(n))}` : "";
  return <Navigate to={`/contracts/new${qs}`} replace />;
}
