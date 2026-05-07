import { AxiosError } from "axios";

import { lilyApiClient } from "@contract-agreement/shared/api/lily-http-client";
import type { LilySvoApiResponse } from "@contract-agreement/shared/types/lily-api.types";

function axiosErrorMessage(e: unknown): string {
  if (e instanceof AxiosError) {
    return e.message || "Request failed";
  }
  if (e instanceof Error) return e.message;
  return "Unknown error";
}

/** Minimal fields from `GET /api/v1/svo/service-offers/{id}` for list display links. */
export type SvoOfferDisplayRow = {
  id: number;
  serviceName: string;
  serviceCode: string;
};

export async function getSvoServiceOfferById(id: number): Promise<SvoOfferDisplayRow> {
  try {
    const res = await lilyApiClient.get<
      LilySvoApiResponse<{ id: number; serviceName?: string; serviceCode?: string }>
    >(`/svo/service-offers/${id}`);
    const envelope = res.data;
    if (!envelope.success || envelope.data == null) {
      throw new Error(envelope.message ?? "Request failed");
    }
    const d = envelope.data;
    return {
      id: d.id,
      serviceName: d.serviceName?.trim() || `Service #${d.id}`,
      serviceCode: d.serviceCode?.trim() ?? "",
    };
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}
