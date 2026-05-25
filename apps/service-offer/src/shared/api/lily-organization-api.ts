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

/** OpenAPI `OrganizationDto` / `GET /organizations/{id}`. */
export type LilyOrganizationDto = {
  id: number;
  name?: string | null;
  code?: string | null;
  createdAt?: string;
  updatedAt?: string;
  companyTaxId?: string | null;
  registeredAddress?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
};

/** `GET /api/v1/organizations/{id}` */
export async function getLilyOrganizationById(id: number): Promise<LilyOrganizationDto> {
  try {
    const res = await lilyApiClient.get<LilySvoApiResponse<LilyOrganizationDto>>(
      `/organizations/${id}`,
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
