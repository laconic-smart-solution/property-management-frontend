import { AxiosError } from "axios";
import { readOrganizationIdFromCookie } from "@repo/auth-shared";

export function parseCurrentOrganizationId(): number | undefined {
  const raw = readOrganizationIdFromCookie();
  if (raw == null || raw === "") return undefined;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1) return undefined;
  return n;
}

export function orgSettingsErrorMessage(e: unknown): string {
  if (e instanceof AxiosError) {
    return (
      (e.response?.data as { message?: string } | undefined)?.message ||
      e.message
    );
  }
  if (e instanceof Error) return e.message;
  return "Could not load organization settings";
}

export const orgSettingsQueryKey = (id: number) =>
  ["organization-settings", id] as const;
