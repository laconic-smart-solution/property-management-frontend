import type { TnntPageMeta, TnntPageResult } from "../types/cust-lease-api.types";

function readNumber(v: unknown): number | undefined {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  return undefined;
}

export function parseTnntPageMeta(raw: unknown): TnntPageMeta {
  if (raw == null) return {};
  if (typeof raw === "string") {
    const s = raw.trim();
    if (!s) return {};
    try {
      const parsed: unknown = JSON.parse(s);
      return typeof parsed === "object" && parsed !== null ? (parsed as TnntPageMeta) : {};
    } catch {
      return {};
    }
  }
  if (typeof raw !== "object") return {};
  return raw as TnntPageMeta;
}

export function toTnntPageResult<T>(
  data: T[] | undefined | null,
  metaRaw: unknown,
  req: { pageNumber: number; pageSize: number },
): TnntPageResult<T> {
  const dataArr = Array.isArray(data) ? data : [];
  const meta = parseTnntPageMeta(metaRaw);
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
