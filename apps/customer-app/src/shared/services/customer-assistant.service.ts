import axios from "axios";
import { getAccessToken } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";
import type {
  CustomerAssistantEnvelope,
  CustomerAssistantRequest,
  CustomerAssistantResponse,
} from "@customer-app/shared/types/customer-assistant.types";
import { attachCustomerOrganizationIdInterceptor } from "@customer-app/shared/lib/customer-org-header";

const bookingAssistantClient = axios.create({
  baseURL: `${appEnv.bookingsApiOrigin}/api/v1/bookings`,
  headers: { "Content-Type": "application/json" },
});

bookingAssistantClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  return config;
});

attachCustomerOrganizationIdInterceptor(bookingAssistantClient);

export const customerAssistantService = {
  askBookingAssistant: async (
    payload: CustomerAssistantRequest,
  ): Promise<CustomerAssistantResponse> => {
    const res = await bookingAssistantClient.post<CustomerAssistantEnvelope>(
      "/ai/customer-assistant",
      payload,
    );
    return res.data.data;
  },

  askPropertyAssistant: async (
    payload: CustomerAssistantRequest,
  ): Promise<CustomerAssistantResponse> => {
    const res = await bookingAssistantClient.post<CustomerAssistantEnvelope>(
      "/ai/property-assistant",
      payload,
    );
    return res.data.data;
  },
};
