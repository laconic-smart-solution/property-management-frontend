import {
  attach401RefreshInterceptor,
  attachOrganizationIdInterceptor,
} from "@repo/auth-ui";
import axios, { AxiosError, type AxiosResponse } from "axios";
import { appEnv } from "@repo/config/public-env";
import { PRTY_CODE_VALUE_CATEGORY_DOCUMENT_TYPE } from "./document-type-category";

export type DocumentTypePageRow = {
  id: number;
  type: string;
  color?: string;
};

export type FetchDocumentTypesPageableParams = {
  prtyApiOrigin?: string;
  getAccessToken: () => string | null | undefined;
  pageNumber: number;
  pageSize: number;
  /** Passed as `filter.type` for server-side name search (same as unit types). */
  typeSearch?: string;
};

function isFailureEnvelope(data: unknown): boolean {
  if (!data || typeof data !== "object") return false;
  const s = (data as { success?: unknown }).success;
  return s === false || s === 0;
}

function rejectAsEnvelopeError(response: AxiosResponse): Promise<never> {
  const data = response.data as { message?: string };
  const err = new AxiosError(
    data.message ?? "Request failed",
    String(response.status),
    response.config,
    response.request,
    response,
  );
  return Promise.reject(err);
}

function unwrapEnvelope<T>(data: unknown): T {
  if (
    data &&
    typeof data === "object" &&
    "data" in data &&
    (data as { data: unknown }).data !== undefined
  ) {
    return (data as { data: T }).data;
  }
  return data as T;
}

function isDocumentTypeRow(
  row: Record<string, unknown>,
): row is Record<string, unknown> & { id: number } {
  return typeof row.id === "number";
}

/**
 * POST `/api/v1/code-value-types/pageable` with `filter.category` DOCUMENT_TYPE
 * (same endpoint and body shape as unit types, category UNIT_TYPE).
 */
export async function fetchDocumentTypesPageable(
  params: FetchDocumentTypesPageableParams,
): Promise<{ items: DocumentTypePageRow[] }> {
  let tokenOverride: string | null = null;
  const bearer = () => tokenOverride ?? params.getAccessToken() ?? undefined;

  const client = axios.create();
  client.interceptors.request.use((config) => {
    const t = bearer();
    if (t) {
      config.headers = config.headers ?? {};
      (config.headers as Record<string, string>).Authorization = `Bearer ${t}`;
    }
    return config;
  });
  attachOrganizationIdInterceptor(client);
  client.interceptors.response.use(
    (response) => {
      if (isFailureEnvelope(response.data)) {
        return rejectAsEnvelopeError(response);
      }
      return response;
    },
    (error: unknown) => Promise.reject(error),
  );

  const onTok = (t: string) => {
    tokenOverride = t;
  };
  attach401RefreshInterceptor(client, { onAccessTokenUpdated: onTok });

  const origin = (params.prtyApiOrigin ?? appEnv.prtyApiOrigin).replace(
    /\/$/,
    "",
  );

  const filter: Record<string, string> = {
    category: PRTY_CODE_VALUE_CATEGORY_DOCUMENT_TYPE,
  };
  const q = params.typeSearch?.trim();
  if (q) filter.type = q;

  const body = {
    pageNumber: params.pageNumber,
    pageSize: params.pageSize,
    filter,
  };

  const res = await client.post<unknown>(
    `${origin}/api/v1/code-value-types/pageable`,
    body,
  );

  const inner = unwrapEnvelope<unknown>(res.data);
  const rows = Array.isArray(inner) ? inner : [];

  const items: DocumentTypePageRow[] = rows
    .filter((r): r is Record<string, unknown> => r != null && typeof r === "object")
    .filter(isDocumentTypeRow)
    .map((r) => ({
      id: r.id,
      type: String(r.type ?? "").trim(),
      color: typeof r.color === "string" ? r.color.trim() : undefined,
    }))
    .filter((r) => r.type.length > 0);

  return { items };
}

/** Matches api-docs `CodeValueTypePageRequest.pageSize.maximum` (500). */
const LIST_FETCH_PAGE_SIZE = 500;

export type FetchAllDocumentTypeCodeValuesOptions = {
  prtyApiOrigin?: string;
  getAccessToken: () => string | null | undefined;
};

/**
 * Loads every DOCUMENT_TYPE row via repeated `POST /api/v1/code-value-types/pageable`
 * (per api-docs; do not use `GET /api/v1/code-value-types` for lists).
 */
export async function fetchAllDocumentTypeCodeValuesPageable(
  options: FetchAllDocumentTypeCodeValuesOptions,
): Promise<DocumentTypePageRow[]> {
  const acc: DocumentTypePageRow[] = [];
  let pageNumber = 1;
  while (true) {
    const { items } = await fetchDocumentTypesPageable({
      ...options,
      pageNumber,
      pageSize: LIST_FETCH_PAGE_SIZE,
    });
    acc.push(...items);
    if (items.length < LIST_FETCH_PAGE_SIZE) break;
    pageNumber += 1;
  }
  return acc;
}
