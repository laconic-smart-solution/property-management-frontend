import { useParams } from "react-router-dom";

/**
 * Org segment when auth is nested (e.g. `/:organizationCode/login`).
 * Customer-app uses `organizationCode`; `orgCode` is supported as an alternate param name.
 */
export function useRouteOrganizationCode(): string | undefined {
  const { organizationCode, orgCode } = useParams<{
    organizationCode?: string;
    orgCode?: string;
  }>();
  const raw = organizationCode?.trim() || orgCode?.trim();
  return raw || undefined;
}
