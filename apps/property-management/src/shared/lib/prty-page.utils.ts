import type { PrtyPageMeta, PrtyPageResult } from "@property-management/shared/types/prty-api.types";

function readNumber(v: unknown): number | undefined {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  return undefined;
}

export function parsePrtyPageMeta(raw: unknown): PrtyPageMeta {
  if (!raw || typeof raw !== "object") return {};
  return raw as PrtyPageMeta;
}

/**
 * Builds a page result. If the API omits totals in `meta`, infers from payload size
 * (last page: exact count; full page: unknown total → at least current end index).
 */
export function toPrtyPageResult<T>(
  data: T[] | undefined | null,
  metaRaw: unknown,
  req: { pageNumber: number; pageSize: number },
): PrtyPageResult<T> {
  const dataArr = Array.isArray(data) ? data : [];
  const meta = parsePrtyPageMeta(metaRaw);
  const pageNumber = Math.max(1, req.pageNumber);
  const pageSize = Math.max(1, req.pageSize);

  let totalElements =
    readNumber(meta.totalElements) ??
    readNumber((meta as { totalCount?: unknown }).totalCount);

  if (totalElements == null && readNumber(meta.totalPages) != null && meta.totalPages! > 0) {
    totalElements = Math.max(0, Math.round(meta.totalPages! * pageSize));
  }

  let totalPages = readNumber(meta.totalPages);
  if (totalElements != null) {
    totalPages = Math.max(1, Math.ceil(totalElements / pageSize));
  } else if (dataArr.length < pageSize) {
    totalElements = (pageNumber - 1) * pageSize + dataArr.length;
    totalPages = pageNumber;
  } else {
    totalElements = pageNumber * pageSize + 1;
    totalPages = pageNumber + 1;
  }

  return {
    data: dataArr,
    meta,
    totalCount: totalElements,
    totalPages,
  };
}
