import type { AuthSession, AuthUser } from "@repo/auth-shared";
import { apiClient, authClient } from "../api/client";

export type ApiEnvelope<T> = {
  success: boolean;
  code: number;
  message: string;
  data: T;
  meta?: unknown;
};

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SignUpRequest {
  loginEmail: string;
  loginName: string;
  password: string;
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
}

export interface SSOToken {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  refresh_expires_in: number;
  token_type: string;
  id_token?: string | null;
  scope?: string;
  session_state?: string;
  "not-before-policy"?: number;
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
  userId: string;
  email: string;
  fullName: string;
  phoneNumber: string | null;
  profilePictureUrl: string | null;
  role: string;
  status: string;
}

function inferDemoRole(email: string): "admin" | "customer" {
  const e = email.toLowerCase();
  if (e.includes("admin")) return "admin";
  return "customer";
}

async function demoLogin(credentials: LoginCredentials): Promise<AuthSession> {
  await new Promise((r) => setTimeout(r, 300));
  const role = inferDemoRole(credentials.email);
  const user: AuthUser = {
    id: `demo-${role}`,
    email: credentials.email.trim(),
    name: credentials.email.split("@")[0] || "User",
    role,
    avatarUrl: null,
    phoneNumber: null,
    profilePictureUrl: null,
  };
  const accessToken = `demo.${role}.${btoa(credentials.email)}`;
  return {
    accessToken,
    refreshToken: `demo_refresh.${accessToken}`,
    user,
  };
}

export const authService = {
  getMe: async (): Promise<AuthMeResponse> => {
    const res = await apiClient.get<ApiEnvelope<AuthMeResponse>>("/auth/me");
    return res.data.data;
  },

  signInToSSO: async (credentials: LoginCredentials): Promise<SSOLoginResponse> => {
    const res = await authClient.post<{ data: SSOLoginResponse }>(
      "/lcn-sso/auth/login",
      {
        username: credentials.email,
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

  signUp: async (payload: SignUpRequest): Promise<ApiEnvelope<AuthMeResponse>> => {
    const res = await apiClient.post<ApiEnvelope<AuthMeResponse>>(
      "/auth/signup",
      payload,
    );
    return res.data;
  },

  refreshAccessToken: async (
    refreshToken: string,
  ): Promise<{ access_token: string; refresh_token: string }> => {
    const res = await authClient.post<{ data: { access_token: string; refresh_token: string } }>(
      `/lcn-sso/auth/refresh?refreshToken=${encodeURIComponent(refreshToken)}`,
      null,
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          accept: "*/*",
        },
      },
    );
    return res.data.data;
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

  resetPassword: async (payload: ResetPasswordRequest, accessToken: string): Promise<void> => {
    await authClient.post(
      `/lcn-sso/auth/change-password?accessToken=${encodeURIComponent(accessToken)}`,
      payload,
    );
  },
};

export async function signIn(credentials: LoginCredentials): Promise<AuthSession> {
  const mode = import.meta.env.VITE_AUTH_MODE ?? "demo";
  if (mode !== "api") {
    return demoLogin(credentials);
  }

  const res = await authService.signInToSSO(credentials);
  const accessToken = res.token.access_token;
  const refreshToken = res.token.refresh_token;

  // Seed minimal user while OTP / /auth/me resolves.
  const seededUser: AuthUser = {
    id: String(res.userId),
    email: res.email,
    name: res.email,
    role: "customer",
    avatarUrl: null,
    phoneNumber: null,
    profilePictureUrl: null,
  };

  return { accessToken, refreshToken, user: seededUser };
}
