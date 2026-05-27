import { AxiosError } from "axios";
import { lilyApiClient } from "@rental-service/shared/api/lily-http-client";
import type { LilySvoApiResponse } from "@rental-service/shared/types/lily-api.types";

function axiosErrorMessage(e: unknown): string {
  if (e instanceof AxiosError) {
    return e.message || "Request failed";
  }
  if (e instanceof Error) return e.message;
  return "Unknown error";
}

export type LilyOrganizationDto = {
  id: number;
  name?: string | null;
  code?: string | null;
};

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
