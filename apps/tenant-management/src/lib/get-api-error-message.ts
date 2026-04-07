/** Best-effort message for TanStack Query / Axios / Error failures. */
export function getApiErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  if (typeof error === "object" && error !== null) {
    const o = error as {
      message?: unknown;
      response?: { data?: { message?: unknown; detail?: unknown } };
    };
    const data = o.response?.data;
    if (typeof data?.message === "string") return data.message;
    if (typeof data?.detail === "string") return data.detail;
    if (typeof o.message === "string") return o.message;
  }
  return "Something went wrong. Please try again.";
}
