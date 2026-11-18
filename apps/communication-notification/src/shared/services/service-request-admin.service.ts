import { serviceRequestClient } from "@communication-notification/shared/api/service-request-client";

/** Mirrors lily-backend `/api/v1/service-requests` (ServiceRequestDto). */
export type AdminServiceRequestOffer = {
  id: number;
  amount: number;
  note: string | null;
  status: "PENDING" | "ACCEPTED" | "SUPERSEDED" | "EXPIRED";
  expiresAt: string;
  createdAt: string | null;
};

export type AdminServiceRequest = {
  id: number;
  sourceType: "CUSTOMER_BOOKING" | "RENTAL_CONTRACT";
  sourceId: number;
  customerUserId: number;
  description: string | null;
  status:
    | "REQUESTED"
    | "OFFERED"
    | "AWAITING_PAYMENT"
    | "IN_PROGRESS"
    | "DONE"
    | "CANCELLED"
    | "DECLINED";
  currentOfferId: number | null;
  invoiceId: number | null;
  invoiceStatus: string | null;
  paid: boolean;
  createdAt: string | null;
  acceptedAt: string | null;
  offers: AdminServiceRequestOffer[];
};

type ApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data: T;
};

export const serviceRequestAdminService = {
  listAll: async (): Promise<AdminServiceRequest[]> => {
    const res = await serviceRequestClient.get<ApiEnvelope<AdminServiceRequest[]>>(
      "/service-requests/admin",
    );
    return res.data.data;
  },

  offer: async (
    requestId: number,
    body: { amount: number; note?: string },
  ): Promise<AdminServiceRequest> => {
    const res = await serviceRequestClient.post<ApiEnvelope<AdminServiceRequest>>(
      `/service-requests/${requestId}/offer`,
      body,
    );
    return res.data.data;
  },

  decline: async (requestId: number): Promise<AdminServiceRequest> => {
    const res = await serviceRequestClient.post<ApiEnvelope<AdminServiceRequest>>(
      `/service-requests/${requestId}/decline`,
    );
    return res.data.data;
  },

  start: async (requestId: number): Promise<AdminServiceRequest> => {
    const res = await serviceRequestClient.post<ApiEnvelope<AdminServiceRequest>>(
      `/service-requests/${requestId}/start`,
    );
    return res.data.data;
  },

  markDone: async (requestId: number): Promise<AdminServiceRequest> => {
    const res = await serviceRequestClient.post<ApiEnvelope<AdminServiceRequest>>(
      `/service-requests/${requestId}/done`,
    );
    return res.data.data;
  },
};
