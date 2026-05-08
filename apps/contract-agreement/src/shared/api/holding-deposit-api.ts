import { AxiosError } from "axios";
import { lilyApiClient } from "@contract-agreement/shared/api/lily-http-client";
import type {
  HoldingDepositAgreementDto,
  HoldingDepositConvertBody,
  HoldingDepositExtensionCreateBody,
  HoldingDepositForfeitBody,
  HoldingDepositPageRequest,
  HoldingDepositUpsertBody,
  LilyEnvelope,
  LilyPageMeta,
} from "@contract-agreement/shared/types/holding-deposit.types";

function axiosErrorMessage(e: unknown): string {
  if (e instanceof AxiosError) {
    return e.message || "Request failed";
  }
  if (e instanceof Error) return e.message;
  return "Unknown error";
}

function unwrap<T>(envelope: LilyEnvelope<T>): T {
  if (!envelope.success || envelope.data == null) {
    throw new Error(envelope.message ?? "Request failed");
  }
  return envelope.data;
}

export async function pageHoldingDeposits(
  body: HoldingDepositPageRequest,
): Promise<{ items: HoldingDepositAgreementDto[]; meta: LilyPageMeta | null }> {
  try {
    const res = await lilyApiClient.post<LilyEnvelope<HoldingDepositAgreementDto[]>>(
      "/holding-deposit-agreements/pageable",
      {
        pageNumber: body.pageNumber ?? 1,
        pageSize: body.pageSize ?? 20,
        sortBy: body.sortBy ?? "updatedAt",
        sortOrder: body.sortOrder ?? "DESC",
        filter: body.filter ?? {},
      },
    );
    const envelope = res.data;
    if (!envelope.success || envelope.data == null) {
      throw new Error(envelope.message ?? "Request failed");
    }
    return { items: envelope.data, meta: envelope.meta ?? null };
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}

export async function getHoldingDepositById(id: number): Promise<HoldingDepositAgreementDto> {
  try {
    const res = await lilyApiClient.get<LilyEnvelope<HoldingDepositAgreementDto>>(
      `/holding-deposit-agreements/${id}`,
    );
    return unwrap(res.data);
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}

export async function createHoldingDeposit(
  body: HoldingDepositUpsertBody,
): Promise<HoldingDepositAgreementDto> {
  try {
    const res = await lilyApiClient.post<LilyEnvelope<HoldingDepositAgreementDto>>(
      "/holding-deposit-agreements",
      body,
    );
    return unwrap(res.data);
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}

export async function updateHoldingDeposit(
  id: number,
  body: HoldingDepositUpsertBody,
): Promise<HoldingDepositAgreementDto> {
  try {
    const res = await lilyApiClient.put<LilyEnvelope<HoldingDepositAgreementDto>>(
      `/holding-deposit-agreements/${id}`,
      body,
    );
    return unwrap(res.data);
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}

export async function submitHoldingDeposit(id: number): Promise<HoldingDepositAgreementDto> {
  try {
    const res = await lilyApiClient.post<LilyEnvelope<HoldingDepositAgreementDto>>(
      `/holding-deposit-agreements/${id}/submit`,
      {},
    );
    return unwrap(res.data);
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}

export async function convertHoldingDeposit(
  id: number,
  body: HoldingDepositConvertBody,
): Promise<HoldingDepositAgreementDto> {
  try {
    const res = await lilyApiClient.post<LilyEnvelope<HoldingDepositAgreementDto>>(
      `/holding-deposit-agreements/${id}/convert`,
      body,
    );
    return unwrap(res.data);
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}

export async function forfeitHoldingDeposit(
  id: number,
  body: HoldingDepositForfeitBody = {},
): Promise<HoldingDepositAgreementDto> {
  try {
    const res = await lilyApiClient.post<LilyEnvelope<HoldingDepositAgreementDto>>(
      `/holding-deposit-agreements/${id}/forfeit`,
      body,
    );
    return unwrap(res.data);
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}

export async function addHoldingDepositExtension(
  id: number,
  body: HoldingDepositExtensionCreateBody,
): Promise<HoldingDepositAgreementDto> {
  try {
    const res = await lilyApiClient.post<LilyEnvelope<HoldingDepositAgreementDto>>(
      `/holding-deposit-agreements/${id}/extensions`,
      body,
    );
    return unwrap(res.data);
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}

export async function getSuggestedHoldingDepositDocumentRef(): Promise<string> {
  try {
    const res = await lilyApiClient.get<LilyEnvelope<string>>(
      "/holding-deposit-agreements/suggested-document-ref",
    );
    return unwrap(res.data);
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}

export async function getHoldingDepositPdfBlob(
  id: number,
  options: { download?: boolean } = {},
): Promise<Blob> {
  try {
    const res = await lilyApiClient.get(
      `/holding-deposit-agreements/${id}/pdf`,
      {
        params: { download: options.download === true },
        responseType: "blob",
        headers: { Accept: "application/pdf" },
      },
    );
    return res.data as Blob;
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}
