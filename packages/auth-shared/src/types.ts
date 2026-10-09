/** Roles used for routing between admin and customer surfaces. */
export type AuthRole = "admin" | "customer";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: AuthRole;
  roleId?: number;
  roleName?: string;
  /** Optional profile URL from IdP / `/auth/me`. */
  avatarUrl?: string | null;
  phoneNumber?: string | null;
  profilePictureUrl?: string | null;
}

export interface AuthSession {
  accessToken: string;
  refreshToken?: string;
  user: AuthUser;
}
