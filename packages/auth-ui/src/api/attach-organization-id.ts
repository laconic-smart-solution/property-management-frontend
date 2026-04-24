import { applyXOrganizationIdHeader } from "@repo/auth-shared";
import type { AxiosInstance } from "axios";

/**
 * Adds `x-organization-id` from cookie on every request to this client.
 */
export function attachOrganizationIdInterceptor(
  client: AxiosInstance,
): void {
  client.interceptors.request.use((config) => {
    config.headers = config.headers ?? {};
    applyXOrganizationIdHeader(
      config.headers as Record<string, string | undefined>,
    );
    return config;
  });
}
