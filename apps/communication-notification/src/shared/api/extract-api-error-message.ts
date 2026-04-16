import axios, { AxiosError } from "axios";

export function extractApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const e = error as AxiosError<{ message?: string; error?: string }>;
    return (
      e.response?.data?.message ??
      e.response?.data?.error ??
      e.message ??
      "Request failed"
    );
  }
  if (error instanceof Error) return error.message;
  return "Request failed";
}
