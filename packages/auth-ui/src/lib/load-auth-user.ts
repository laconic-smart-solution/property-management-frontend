import type { AuthUser } from "@repo/auth-shared";
import { authService } from "../shared/services/auth.service";
import { useAuthStore } from "../store/auth.store";

export const ACCOUNT_NOT_REGISTERED_MESSAGE =
  "This account is not registered with the property system. Contact support.";

/** The identity server accepted the sign-in, but there is no local user row for it. */
export class AccountNotRegisteredError extends Error {
  constructor() {
    super(ACCOUNT_NOT_REGISTERED_MESSAGE);
    this.name = "AccountNotRegisteredError";
  }
}

type MeResponse = Awaited<ReturnType<typeof authService.getMe>>;

export function userFromMe(
  me: MeResponse,
  fallbackUserId: number,
  fallbackEmail: string,
): AuthUser {
  const fullName =
    `${String(me.firstName ?? "").trim()} ${String(me.lastName ?? "").trim()}`.trim();
  return {
    id: String(me.id ?? fallbackUserId),
    email: String(me.email ?? fallbackEmail),
    name: fullName || String(me.username ?? me.email ?? fallbackEmail),
    role: String(me.roleName).toLowerCase() === "admin" ? "admin" : "customer",
    roleId: me.roleId ?? (String(me.roleName).toLowerCase().includes("admin") ? 2 : undefined),
    roleName: me.roleName,
    avatarUrl: null,
    phoneNumber: null,
    profilePictureUrl: null,
  };
}

/**
 * Loads the local user for a just-signed-in identity-server account.
 * The session must already be stored so the request carries the token; if the
 * load fails, the session is cleared again so no half-signed-in state remains.
 */
export async function loadAuthUserAfterSignIn(
  userId: number,
  email: string,
): Promise<AuthUser> {
  try {
    const me = await authService.getMe(String(userId));
    return userFromMe(me, userId, email);
  } catch (e: unknown) {
    useAuthStore.getState().logout();
    const status = (e as { response?: { status?: number } }).response?.status;
    if (status === 404) {
      throw new AccountNotRegisteredError();
    }
    throw e;
  }
}
