import { AxiosError } from "axios";
import { lilyApiClient } from "@contract-agreement/shared/api/lily-http-client";
import type { LilySvoApiResponse, LilySvoPageMeta } from "@contract-agreement/shared/types/lily-api.types";
import type {
  SvoServiceOfferListRow,
  SvoServiceOffersPageRequest,
} from "@contract-agreement/shared/types/svo-service-offer-lite.types";

function axiosErrorMessage(e: unknown): string {
  if (e instanceof AxiosError) {
    return e.message || "Request failed";
  }
  if (e instanceof Error) return e.message;
  return "Unknown error";
}

/** Lily `POST /svo/service-offers/pageable` for combobox search. */
export async function postSvoServiceOffersPageable(
  body: SvoServiceOffersPageRequest,
): Promise<{ items: SvoServiceOfferListRow[]; meta: LilySvoPageMeta | null }> {
  try {
    const res = await lilyApiClient.post<LilySvoApiResponse<SvoServiceOfferListRow[]>>(
      "/svo/service-offers/pageable",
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
