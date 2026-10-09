import { useQuery } from "@tanstack/react-query";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import {
  resolveAuthServerUserId,
  resolveCustomerNumericUserId,
} from "@customer-app/shared/lib/customer-auth-server-user-id";
import { customerInvoiceClient } from "@customer-app/shared/api/customer-invoice-client";
import type { TnntApiEnvelope } from "@customer-app/shared/types/cust-lease-api.types";
import { customerKeys } from "./customer.query-keys";

type LilyUserIdPayload = { id?: number | null };

/**
 * Lily `customerUser.id` for contract filters.
 * Session `user.id` is used when it is already a positive integer; otherwise
 * `GET /users/auth/{jwtSub}` maps Keycloak `sub` to the Lily user row.
 */
export function useCustomerLilyNumericUserId() {
  const session = useAuthSession();
  const fromSession = resolveCustomerNumericUserId(session);
  const authServerUserId = resolveAuthServerUserId(session);
  const token = Boolean(session?.accessToken);

  const lookup = useQuery({
    queryKey: customerKeys.lilyUser.byAuthServerId(authServerUserId),
    queryFn: async () => {
      const res = await customerInvoiceClient.get<TnntApiEnvelope<LilyUserIdPayload>>(
        `/users/auth/${encodeURIComponent(authServerUserId)}`,
      );
      return res.data.data;
    },
    enabled: fromSession == null && token && Boolean(authServerUserId),
    staleTime: 5 * 60_000,
    retry: 1,
  });

  const lookedUp =
    lookup.data?.id != null && Number.isFinite(lookup.data.id) && lookup.data.id > 0
      ? lookup.data.id
      : null;

  return {
    customerUserId: fromSession ?? lookedUp,
    isResolving: fromSession == null && lookup.isLoading,
  };
}
