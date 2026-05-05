import type { LilySvoListPageableBody } from "@service-offer/shared/api/svo-lily-api";

/** Maps combobox query: compact token-like text → code match; otherwise name contains match. */
export function buildSvoOfferComboboxFilter(search: string): LilySvoListPageableBody["filter"] {
  const q = search.trim();
  if (!q) return undefined;
  const codeLike =
    /^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(q) &&
    !/\s/.test(q) &&
    q.length <= 64;
  return codeLike ? { serviceCode: q } : { serviceName: q };
}
