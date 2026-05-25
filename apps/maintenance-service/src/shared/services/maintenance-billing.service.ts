import axios from "axios";
import { maintenanceClient } from "../api/maintenance-client";

type ApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data: T;
};

export type MaintenanceTicketTaxInvoiceSummary = {
  id: number;
  status: string;
  taxInvoiceNumber: string | null;
  grandTotalThb: number | null;
  paidAt: string | null;
};

type TaxInvoiceDetailDto = {
  id?: number;
  status?: string | null;
  document?: {
    taxInvoiceNumber?: string | null;
  } | null;
  grandTotal?: number | string | null;
  paidAt?: string | null;
};

function toNumber(value: number | string | null | undefined): number | null {
  if (value == null) return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

function mapDetail(dto: TaxInvoiceDetailDto): MaintenanceTicketTaxInvoiceSummary | null {
  if (dto.id == null || !Number.isFinite(dto.id)) return null;
  return {
    id: dto.id,
    status: String(dto.status ?? "ISSUED").trim().toUpperCase(),
    taxInvoiceNumber: dto.document?.taxInvoiceNumber?.trim() || null,
    grandTotalThb: toNumber(dto.grandTotal),
    paidAt: dto.paidAt?.trim() || null,
  };
}

export const maintenanceBillingService = {
  /** `GET /billing/tax-invoices/latest/by-maintenance-ticket/{ticketId}` */
  getLatestTaxInvoiceByTicketId: async (
    ticketId: number,
  ): Promise<MaintenanceTicketTaxInvoiceSummary | null> => {
    try {
      const res = await maintenanceClient.get<ApiEnvelope<TaxInvoiceDetailDto>>(
        `/billing/tax-invoices/latest/by-maintenance-ticket/${ticketId}`,
      );
      const dto = res.data?.data;
      if (!dto) return null;
      return mapDetail(dto);
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return null;
      }
      throw error;
    }
  },
};
