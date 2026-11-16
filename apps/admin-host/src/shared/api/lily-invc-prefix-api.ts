import { lilyBillingClient } from "@/shared/api/lily-billing-client";
import type { LilyBillingApiResponse } from "@/shared/api/lily-tax-invoice-api";

export type InvcPrefix = {
  id: number;
  organizationId?: number | null;
  name: string;
  description?: string | null;
  descriptionDetail?: string | null;
  note?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type InvcPrefixInput = {
  name: string;
  description?: string | null;
  descriptionDetail?: string | null;
  note?: string | null;
};

export async function getInvcPrefixes(): Promise<InvcPrefix[]> {
  const res = await lilyBillingClient.get<LilyBillingApiResponse<InvcPrefix[]>>("/invc-prefixes");
  return res.data?.data ?? [];
}

export async function createInvcPrefix(payload: InvcPrefixInput): Promise<InvcPrefix> {
  const res = await lilyBillingClient.post<LilyBillingApiResponse<InvcPrefix>>("/invc-prefixes", payload);
  if (!res.data?.data) {
    throw new Error(res.data?.message || "Failed to create invoice prefix");
  }
  return res.data.data;
}

export async function updateInvcPrefix(id: number, payload: InvcPrefixInput): Promise<InvcPrefix> {
  const res = await lilyBillingClient.put<LilyBillingApiResponse<InvcPrefix>>(`/invc-prefixes/${id}`, payload);
  if (!res.data?.data) {
    throw new Error(res.data?.message || "Failed to update invoice prefix");
  }
  return res.data.data;
}

export async function deleteInvcPrefix(id: number): Promise<void> {
  await lilyBillingClient.delete(`/invc-prefixes/${id}`);
}
