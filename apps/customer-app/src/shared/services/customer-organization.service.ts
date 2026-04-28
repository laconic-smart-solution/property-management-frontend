import { appEnv } from "@repo/config/public-env";
import type {
  ApiResponseOrganizationDto,
  CustomerOrganizationDto,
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
