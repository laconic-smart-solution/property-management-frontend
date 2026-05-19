import { prtyClient } from "@repo/property-management/src/shared/api/prty-client";
import type {
  ApiEnvelope,
  PrtyUnitDto,
  PrtyUnitPageRequest,
} from "@repo/property-management/src/shared/types/prty-api.types";

function readNumber(v: unknown): number | undefined {
  if (typeof v !== "number" || Number.isNaN(v)) return undefined;
  return v;
}

/** `POST /api/v1/prty/units/pageable` — org-scoped (same client as property-management). */
export async function postPrtyUnitsPageable(
  body: PrtyUnitPageRequest,
): Promise<{ data: PrtyUnitDto[]; totalPages: number }> {
  const pageNumber = Math.max(1, body.pageNumber);
  const pageSize = Math.max(1, body.pageSize);
  const res = await prtyClient.post<ApiEnvelope<PrtyUnitDto[]>>("/units/pageable", {
    pageNumber,
    pageSize,
    sortBy: body.sortBy,
    sortOrder: body.sortOrder,
    filter: body.filter ?? {},
  });
  const envelope = res.data;
  const rows = Array.isArray(envelope.data) ? envelope.data : [];
  const meta = envelope.meta as Record<string, unknown> | undefined;
  let totalPages = readNumber(meta?.totalPages);
  if (totalPages == null) {
    const totalEl = readNumber(meta?.totalElements) ?? readNumber(meta?.totalCount);
    if (totalEl != null) {
      totalPages = Math.max(1, Math.ceil(totalEl / pageSize));
    } else if (rows.length < pageSize) {
      totalPages = pageNumber;
    } else {
      totalPages = pageNumber + 1;
    }
  }
  return { data: rows, totalPages: totalPages ?? pageNumber };
}

/** `GET /api/v1/prty/units/{id}` */
export async function getPrtyUnitById(id: number): Promise<PrtyUnitDto> {
  const res = await prtyClient.get<ApiEnvelope<PrtyUnitDto>>(`/units/${id}`);
  const envelope = res.data;
  if (!envelope.data) {
    throw new Error(envelope.message || "Unit not found");
  }
  return envelope.data;
}
