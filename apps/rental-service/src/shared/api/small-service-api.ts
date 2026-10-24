import { lilyApiClient } from "./lily-http-client";

export type SmallServiceDto = {
  id: number;
  organizationId?: number | null;
  title: string;
  description?: string | null;
  fee: number;
  entityType: "BOOKING" | "RENTAL";
  entityId: number;
  status: "PENDING" | "INVOICED" | "CANCELLED";
  taxInvoiceId?: number | null;
  taxInvoiceNumber?: string | null;
  createdAt: string;
  updatedAt?: string;
};

export type SmallServiceCreateRequest = {
  title: string;
  description?: string;
  fee: number;
  entityType: "BOOKING" | "RENTAL";
  entityId: number;
  createInvoiceImmediately?: boolean;
};

type ApiResponse<T> = {
  success: boolean;
  code?: number;
  message?: string;
  data: T;
};

export async function fetchSmallServices(
  entityType: "BOOKING" | "RENTAL",
  entityId: number,
): Promise<SmallServiceDto[]> {
  const res = await lilyApiClient.get<ApiResponse<SmallServiceDto[]>>(
    "/small-services",
    { params: { entityType, entityId } },
  );
  return res.data?.data ?? [];
}

export async function createSmallService(
  body: SmallServiceCreateRequest,
): Promise<SmallServiceDto> {
  const res = await lilyApiClient.post<ApiResponse<SmallServiceDto>>(
    "/small-services",
    body,
  );
  return res.data.data;
}

export async function createSmallServiceInvoice(
  smallServiceId: number,
): Promise<{ id: number }> {
  const res = await lilyApiClient.post<ApiResponse<{ id: number }>>(
    `/small-services/${smallServiceId}/create-invoice`,
  );
  return res.data.data;
}

export async function deleteSmallService(id: number): Promise<void> {
  await lilyApiClient.delete(`/small-services/${id}`);
}
