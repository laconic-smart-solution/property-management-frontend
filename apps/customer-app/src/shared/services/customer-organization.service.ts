import { appEnv } from "@repo/config/public-env";
import type {
  ApiResponseOrganizationDto,
  ApiResponseOrganizationListDto,
  CustomerOrganizationDto,
  CustomerOrganizationPageMeta,
} from "@customer-app/shared/types/customer-organization.types";

/**
 * Public bootstrap: resolves tenant context before `X-Organization-Id` is available.
 * Uses `fetch` so we do not depend on axios instances that require the org header.
 */
export async function fetchCustomerOrganizationByCode(
  code: string,
): Promise<CustomerOrganizationDto> {
  const encoded = encodeURIComponent(code);
  const res = await fetch(
    `${appEnv.baseURL}/api/v1/organizations/code/${encoded}`,
    { credentials: "include" },
  );
  const json = (await res.json()) as ApiResponseOrganizationDto;
  const data = json.data;
  if (!res.ok || json.success === false || data == null || data.id == null) {
    const msg =
      typeof json.message === "string" && json.message.trim().length > 0
        ? json.message
        : res.status === 404
          ? "Organization not found"
          : "Failed to load organization";
    throw new Error(msg);
  }
  return data;
}

/**
 * Public directory at site root: lists organizations so customers can pick a tenant.
 * `POST /api/v1/organizations/pageable` is configured permit-all in Lily for this use case.
 */
export async function fetchCustomerOrganizationsDirectoryPage(body: {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: { name?: string; code?: string };
}): Promise<{
  items: CustomerOrganizationDto[];
  meta: CustomerOrganizationPageMeta | null;
}> {
  const res = await fetch(`${appEnv.baseURL}/api/v1/organizations/pageable`, {
    method: "POST",    
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      pageNumber: body.pageNumber ?? 1,
      pageSize: Math.min(Math.max(body.pageSize ?? 200, 1), 500),
      sortBy: body.sortBy ?? "name",
      sortOrder: body.sortOrder ?? "ASC",
      filter:
        body.filter && Object.keys(body.filter).length > 0
          ? body.filter
          : undefined,
    }),
  });
  const json = (await res.json()) as ApiResponseOrganizationListDto;
  if (!res.ok || json.success === false) {
    const msg =
      typeof json.message === "string" && json.message.trim().length > 0
        ? json.message
        : "Failed to load organizations";
    throw new Error(msg);
  }
  const items = Array.isArray(json.data) ? json.data : [];
  return { items, meta: json.meta ?? null };
}
