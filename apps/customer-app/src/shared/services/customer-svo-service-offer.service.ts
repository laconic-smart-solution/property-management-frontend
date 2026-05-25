import { customerInvoiceClient } from "../api/customer-invoice-client";
import type { TnntApiEnvelope } from "../types/cust-lease-api.types";

/**
 * Customer-safe subset of Lily `ServiceOfferDetailDto` from
 * `GET /api/v1/svo/service-offers/{id}` (no internal notes exposed in UI).
 */
export type CustomerSvoServiceOfferDetail = {
  id: number;
  serviceName: string;
  serviceCode: string;
  standardPriceThb: number;
  billingCycle: string;
  unitOfMeasurement: string;
  description: string;
  minimumContractPeriod?: string | null;
  status: string;
};

export const customerSvoServiceOfferService = {
  getById: async (id: number): Promise<CustomerSvoServiceOfferDetail> => {
    const res = await customerInvoiceClient.get<
      TnntApiEnvelope<CustomerSvoServiceOfferDetail>
    >(`/svo/service-offers/${id}`);
    const d = res.data.data;
    if (d == null || typeof d !== "object") {
      throw new Error(res.data.message ?? "Service not found");
    }
    return d;
  },
};
