import { lilyClient } from "@tenant-management/shared/api/lily-client";

/** Minimal shape from `GET /api/v1/svo/service-offers/{id}` for list/link labels (matches contract-agreement). */
export type SvoOfferDisplayRow = {
  id: number;
  serviceName: string;
  serviceCode: string;
};

type LilySvoEnvelope<T> = {
  success?: boolean;
  data?: T | null;
  message?: string;
};

/** `GET /api/v1/svo/service-offers/{id}` — for service name links on contract rows. */
export async function getSvoServiceOfferById(id: number): Promise<SvoOfferDisplayRow> {
  const res = await lilyClient.get<
    LilySvoEnvelope<{ id: number; serviceName?: string; serviceCode?: string }>
  >(`/svo/service-offers/${id}`);
  const envelope = res.data;
  if (envelope.data == null) {
    throw new Error(envelope.message ?? "Request failed");
  }
  const d = envelope.data;
  return {
    id: d.id,
    serviceName: d.serviceName?.trim() || `Service #${d.id}`,
    serviceCode: d.serviceCode?.trim() ?? "",
  };
}
