import { X_ORGANIZATION_ID_HEADER } from "@repo/auth-shared";
import type { AxiosInstance } from "axios";

let customerOrganizationId: string | null = null;

export function setCustomerOrganizationId(id: string | null): void {
  customerOrganizationId = id != null && id !== "" ? String(id) : null;
}

export function getCustomerOrganizationId(): string | null {
  return customerOrganizationId;
}

/**
 * Customer-app tenant context from the URL (`/:organizationCode`) — overrides cookie-based org selection.
 */
export function attachCustomerOrganizationIdInterceptor(
  client: AxiosInstance,
): void {
  client.interceptors.request.use((config) => {
    config.headers = config.headers ?? {};
    const id = getCustomerOrganizationId();
    if (id) {
      (config.headers as Record<string, string | undefined>)[
        X_ORGANIZATION_ID_HEADER
      ] = id;
    }
    return config;
  });
}
