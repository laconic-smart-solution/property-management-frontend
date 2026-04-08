import { useMutation } from "@tanstack/react-query";
import {
  authService,
  type LoginCredentials,
  type ResetPasswordRequest,
  type SignUpRequest,
  type VerifyOTPRequest,
} from "../services/auth.service";

export function getAuthErrorMessage(error: unknown, fallback: string): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    typeof (error as { response?: { data?: { message?: string } } }).response?.data
      ?.message === "string"
  ) {
    return (
      (error as { response?: { data?: { message?: string } } }).response?.data
        ?.message || fallback
    );
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export const useAuthSignInMutation = () =>
  useMutation({
    mutationFn: (body: LoginCredentials) => authService.signInToSSO(body),
  });

export const useAuthSignUpMutation = () =>
  useMutation({
    mutationFn: (body: SignUpRequest) => authService.signUp(body),
  });

export const useAuthVerifyOtpMutation = () =>
  useMutation({
    mutationFn: (body: VerifyOTPRequest) => authService.verifyOTP(body),
  });

export const useAuthResendOtpMutation = () =>
  useMutation({
    mutationFn: (email: string) => authService.resendOTP(email),
  });

export const useAuthResetPasswordMutation = () =>
  useMutation({
    mutationFn: ({
      payload,
      accessToken,
    }: {
      payload: ResetPasswordRequest;
      accessToken: string;
    }) => authService.resetPassword(payload, accessToken),
  });
