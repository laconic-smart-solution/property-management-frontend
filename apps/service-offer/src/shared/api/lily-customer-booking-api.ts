import { AxiosError } from "axios";
import { lilyApiClient } from "@service-offer/shared/api/lily-svo-http-client";
import type { LilySvoApiResponse } from "@service-offer/shared/api/svo-lily-api";

function axiosErrorMessage(e: unknown): string {
  if (e instanceof AxiosError) {
    return e.message || "Request failed";
  }
  if (e instanceof Error) return e.message;
  return "Unknown error";
}

/** Subset of OpenAPI `CustomerBookingDto` for contract-linked entity display. */
export type LilyCustomerBookingDetailDto = {
  id: number;
  bookingReference?: string | null;
  unitName?: string | null;
  customerName?: string | null;
  customerEmail?: string | null;
  bookingDate?: string | null;
  status?: string | null;
  totalPrice?: number | null;
  currencyCode?: string | null;
};

/** `GET /api/v1/bookings/customer-bookings/{id}` */
export async function getLilyCustomerBookingById(
  id: number,
): Promise<LilyCustomerBookingDetailDto> {
  try {
    const res = await lilyApiClient.get<LilySvoApiResponse<LilyCustomerBookingDetailDto>>(
      `/bookings/customer-bookings/${id}`,
    );
    const envelope = res.data;
    if (!envelope.success || envelope.data == null) {
      throw new Error(envelope.message ?? "Request failed");
    }
    return envelope.data;
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}
