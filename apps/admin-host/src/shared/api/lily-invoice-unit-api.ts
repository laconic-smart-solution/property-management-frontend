import { lilyMainClient } from "@/shared/api/lily-main-client";
import type { PageMetaDto } from "@/shared/types/rbac-module.types";
import {
  LILY_CODE_VALUE_CATEGORY_INVOICE_UNIT,
  type LilyInvoiceUnitCreateRequest,
  type LilyInvoiceUnitDto,
  type LilyInvoiceUnitPageRequest,
} from "@/shared/types/lily-invoice-unit.types";

type ApiEnvelope<T, M = unknown> = {
  success: boolean;
  message?: string;
  data: T;
  meta?: M;
};

function unwrapData<T>(res: { data: ApiEnvelope<T> }): T {
  if (res.data.success === false) {
    throw new Error(res.data.message ?? "Request failed");
  }
  return res.data.data;
}

function isInvoiceUnitRow(row: LilyInvoiceUnitDto): boolean {
  return (
    String(row.category ?? "").toUpperCase() ===
    LILY_CODE_VALUE_CATEGORY_INVOICE_UNIT
  );
}

export async function postLilyInvoiceUnitsPageable(
  body: LilyInvoiceUnitPageRequest,
): Promise<{ items: LilyInvoiceUnitDto[]; meta: PageMetaDto | null }> {
  const res = await lilyMainClient.post<
    ApiEnvelope<LilyInvoiceUnitDto[], PageMetaDto>
  >("/code-value-types/pageable", {
    pageNumber: body.pageNumber ?? 1,
    pageSize: body.pageSize ?? 500,
    sortBy: body.sortBy ?? "type",
    sortOrder: body.sortOrder ?? "ASC",
    filter: {
      category: LILY_CODE_VALUE_CATEGORY_INVOICE_UNIT,
      ...body.filter,
    },
  });
  const rows = unwrapData(res);
  const items = (Array.isArray(rows) ? rows : []).filter(isInvoiceUnitRow);
  return { items, meta: res.data.meta ?? null };
}

export async function createLilyInvoiceUnit(
  body: LilyInvoiceUnitCreateRequest,
): Promise<LilyInvoiceUnitDto> {
  const res = await lilyMainClient.post<ApiEnvelope<LilyInvoiceUnitDto>>(
    "/code-value-types",
    {
      category: LILY_CODE_VALUE_CATEGORY_INVOICE_UNIT,
      type: body.type.trim(),
    },
  );
  const row = unwrapData(res);
  if (!isInvoiceUnitRow(row)) {
    throw new Error("Created row is not an invoice unit");
  }
  return row;
}
