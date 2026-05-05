import type { SvoServiceOffersPageFilter } from "@contract-agreement/shared/types/svo-service-offer-lite.types";

/** Maps combobox query: compact token-like text → code match; otherwise name contains match. */
export function buildSvoOfferComboboxFilter(search: string): SvoServiceOffersPageFilter | undefined {
  const q = search.trim();
  if (!q) return undefined;
  const codeLike =
    /^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(q) &&
    !/\s/.test(q) &&
    q.length <= 64;
  return codeLike ? { serviceCode: q } : { serviceName: q };
}
