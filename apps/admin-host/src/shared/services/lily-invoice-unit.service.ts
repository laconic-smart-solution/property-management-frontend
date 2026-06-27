import {
  createLilyInvoiceUnit,
  postLilyInvoiceUnitsPageable,
} from "@/shared/api/lily-invoice-unit-api";
import type {
  LilyInvoiceUnitCreateRequest,
  LilyInvoiceUnitDto,
  LilyInvoiceUnitPageRequest,
} from "@/shared/types/lily-invoice-unit.types";

export const lilyInvoiceUnitService = {
  page: async (
    body: LilyInvoiceUnitPageRequest,
  ): Promise<LilyInvoiceUnitDto[]> => {
    const res = await postLilyInvoiceUnitsPageable(body);
    return res.items;
  },

  getAll: async (): Promise<LilyInvoiceUnitDto[]> => {
    const pageSize = 500;
    let pageNumber = 1;
    const acc: LilyInvoiceUnitDto[] = [];
    while (true) {
      const rows = await lilyInvoiceUnitService.page({ pageNumber, pageSize });
      if (rows.length === 0) break;
      acc.push(...rows);
      if (rows.length < pageSize) break;
      pageNumber += 1;
    }
    return acc;
  },

  create: async (
    body: LilyInvoiceUnitCreateRequest,
  ): Promise<LilyInvoiceUnitDto> => createLilyInvoiceUnit(body),
};
