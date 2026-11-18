import { customerAccountClient } from "@customer-app/shared/api/customer-account-client";
import type {
  CreateServiceRequestInput,
  ServiceRequest,
  ServiceRequestSourceType,
} from "@customer-app/shared/types/customer-service-request.types";

type ApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data: T;
};

export const customerServiceRequestService = {
  /** All my requests, or only those for one booking or rental when a source is given. */
  listMine: async (source?: {
    sourceType: ServiceRequestSourceType;
    sourceId: number;
  }): Promise<ServiceRequest[]> => {
    const res = await customerAccountClient.get<ApiEnvelope<ServiceRequest[]>>(
      "/service-requests/mine",
      { params: source ?? undefined },
    );
    return res.data.data;
  },

  create: async (body: CreateServiceRequestInput): Promise<ServiceRequest> => {
    const res = await customerAccountClient.post<ApiEnvelope<ServiceRequest>>(
      "/service-requests",
      body,
    );
    return res.data.data;
  },

  accept: async (requestId: number): Promise<ServiceRequest> => {
    const res = await customerAccountClient.post<ApiEnvelope<ServiceRequest>>(
      `/service-requests/${requestId}/accept`,
    );
    return res.data.data;
  },

  cancel: async (requestId: number): Promise<ServiceRequest> => {
    const res = await customerAccountClient.post<ApiEnvelope<ServiceRequest>>(
      `/service-requests/${requestId}/cancel`,
    );
    return res.data.data;
  },
};
