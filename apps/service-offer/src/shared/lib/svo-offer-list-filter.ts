import type { LilySvoListPageableBody, LilySvoStatus } from "@service-offer/shared/api/svo-lily-api";

/**
 * Maps search + status to `ServiceOfferListPageFilter` (Lily pageable).
 * Code-like tokens (no spaces) go to `serviceCode`; other text to `serviceName` (contains).
 */
export function buildServiceOfferListFilter(
  search: string,
  status: "all" | LilySvoStatus,
): LilySvoListPageableBody["filter"] | undefined {
  const q = search.trim();
  const out: NonNullable<LilySvoListPageableBody["filter"]> = {};
  if (status !== "all") {
    out.status = status;
  }
  if (q) {
    const codeLike = /^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(q) && !/\s/.test(q) && q.length <= 64;
    if (codeLike) {
      out.serviceCode = q;
    } else {
      out.serviceName = q;
    }
  }
  if (Object.keys(out).length === 0) {
    return undefined;
  }
  return out;
}
