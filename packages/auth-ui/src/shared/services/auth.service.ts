import type { AuthSession, AuthUser } from "@repo/auth-shared";
import { apiClient, authClient } from "../../api/client";

export type ApiEnvelope<T> = {
  success: boolean;
  code: number;
  message: string;
  data: T;
  meta?: unknown;
};

/** `identifier` is sent to SSO as `username` (email or username). */
export interface LoginCredentials {
  identifier: string;
  password: string;
}

export interface SignUpRequest {
  loginEmail: string;
  loginName: string;
  password: string;
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
  /**
   * Resolved on the server using {@code X-Organization-Id}. Defaults to {@link DEFAULT_CUSTOMER_SIGNUP_ROLE_NAME}
   * or {@code import.meta.env.VITE_CUSTOMER_SIGNUP_ROLE_NAME}.
   */
  roleName?: string;
}

/** Must match lily-backend {@code OrganizationServiceImpl.CUSTOMER_ROLE_NAME}. */
export const DEFAULT_CUSTOMER_SIGNUP_ROLE_NAME = "Customer";

type UserAccountCreateRequest = {
  roleId?: number;
  roleName?: string;
  organizationId?: number;
  email: string;
  firstName: string;
  lastName: string;
  username: string;
  authServerUserId?: string;
  password: string;
  status: "ACTIVE" | "SUSPENDED" | "DELETED";
};

export interface SSOToken {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  refresh_expires_in: number;
  token_type: string;
}

export interface SSOLoginResponse {
  userId: number;
  keycloakId: string;
  otpVerified: boolean;
  token: SSOToken;
  email: string;
}

export interface VerifyOTPRequest {
  email: string;
  otp: string;
}

export type VerifyOTPResponse = SSOLoginResponse;

export interface ResendOTPResponse {
  userId: number;
  otpExpiredTime: number;
  refCode: string;
}

export interface ResetPasswordRequest {
  newPassword: string;
}

export interface AuthMeResponse {
  id: number;
  createdAt: string;
  updatedAt: string;
  roleId: number;
  roleName: string;
  email: string;
  firstName: string;
  lastName: string;
  username: string;
  authServerUserId: string;
  status: string;
}

function inferDemoRole(identifier: string): "admin" | "customer" {
  return identifier.toLowerCase().includes("admin") ? "admin" : "customer";
}

async function demoLogin(credentials: LoginCredentials): Promise<AuthSession> {
  await new Promise((r) => setTimeout(r, 250));
  const id = credentials.identifier.trim();
  const role = inferDemoRole(id);
  const displayEmail = id.includes("@") ? id : `${id}@demo.local`;
  const user: AuthUser = {
    id: `demo-${role}`,
    email: displayEmail,
    name: id.includes("@") ? id.split("@")[0] || "User" : id,
    role,
    avatarUrl: null,
    phoneNumber: null,
    profilePictureUrl: null,
  };
  const accessToken = `demo.${role}.${btoa(id)}`;
  return { accessToken, refreshToken: `demo_refresh.${accessToken}`, user };
}

export const authService = {
  getMe: async (authServerUserId: string): Promise<AuthMeResponse> => {
    const res = await apiClient.get<ApiEnvelope<AuthMeResponse>>(
      `/api/v1/users/auth/${authServerUserId}`,
    );
    return res.data.data;
  },

  signInToSSO: async (
    credentials: LoginCredentials,
  ): Promise<SSOLoginResponse> => {
    const res = await authClient.post<{ data: SSOLoginResponse }>(
      "/lcn-sso/auth/login",
      {
        username: credentials.identifier.trim(),
        password: credentials.password,
      },
      {
        headers: {
          accept: "*/*",
          "X-Application-Code": import.meta.env.VITE_APPLICATION_CODE || "",
        },
        withCredentials: false,
      },
    );
    return res.data.data;
  },

  signUp: async (payload: SignUpRequest): Promise<ApiEnvelope<unknown>> => {
    const roleName =
      payload.roleName?.trim() ||
      (import.meta.env.VITE_CUSTOMER_SIGNUP_ROLE_NAME as string | undefined)?.trim() ||
      DEFAULT_CUSTOMER_SIGNUP_ROLE_NAME;
    const request: UserAccountCreateRequest = {
      roleName,
      email: payload.loginEmail,
      firstName: payload.firstName,
      lastName: payload.lastName,
      username: payload.loginName,
      password: payload.password,
      status: "ACTIVE",
    };
    const res = await apiClient.post<ApiEnvelope<unknown>>(
      "/api/v1/users",
      request,
    );
    return res.data;
  },

  resendOTP: async (email: string): Promise<ResendOTPResponse> => {
    const res = await authClient.post<{ data: ResendOTPResponse }>(
      `/lcn-sso/auth/resend-otp/email?email=${encodeURIComponent(email)}`,
      {},
      { headers: { "Content-Type": "application/x-www-form-urlencoded" } },
    );
    return res.data.data;
  },

  verifyOTP: async (payload: VerifyOTPRequest): Promise<VerifyOTPResponse> => {
    const res = await authClient.post<{ data: VerifyOTPResponse }>(
      "/lcn-sso/auth/verify/otp",
      null,
      {
        params: {
          email: payload.email,
          otp: payload.otp,
          applicationCode: import.meta.env.VITE_APPLICATION_CODE || "",
        },
      },
    );
    return res.data.data;
  },

  resetPassword: async (
    payload: ResetPasswordRequest,
    accessToken: string,
  ): Promise<void> => {
    await authClient.post(
      `/lcn-sso/auth/change-password?accessToken=${encodeURIComponent(accessToken)}`,
      payload,
    );
  },

  signIn: async (credentials: LoginCredentials): Promise<AuthSession> => {
    const mode = import.meta.env.VITE_AUTH_MODE ?? "demo";
    if (mode !== "api") return demoLogin(credentials);
    const res = await authService.signInToSSO(credentials);
    return {
      accessToken: res.token.access_token,
      refreshToken: res.token.refresh_token,
      user: {
        id: String(res.userId),
        email: res.email,
        name: res.email,
        role: "customer",
      },
    };
  },
};
