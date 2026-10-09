import * as React from "react";
import { isRouteErrorResponse, useRouteError } from "react-router-dom";
import { ErrorState } from "./error-state";

export type RouteErrorFallbackProps = {
  title?: string;
  /** e.g. a link back home */
  children?: React.ReactNode;
};

function describeRouteError(error: unknown): string {
  if (isRouteErrorResponse(error)) {
    if (typeof error.data === "string" && error.data.trim()) return error.data;
    if (
      error.data &&
      typeof error.data === "object" &&
      "message" in error.data &&
      typeof (error.data as { message: unknown }).message === "string"
    ) {
      return (error.data as { message: string }).message;
    }
    return error.statusText || `Request failed (${error.status})`;
  }
  if (error instanceof Error) return error.message;
  return "An unexpected error occurred.";
}

/**
 * React Router `errorElement` fallback. Use on layout/root routes for loader/action
 * and unmatched route-tree render errors.
 */
export function RouteErrorFallback({
  title = "Something went wrong",
  children,
}: RouteErrorFallbackProps) {
  const error = useRouteError();

  return (
    <div className="flex min-h-[50vh] items-center justify-center p-6">
      <ErrorState
        className="w-full max-w-lg"
        title={title}
        description={describeRouteError(error)}
        onRetry={() => {
          window.location.reload();
        }}
        retryLabel="Reload page"
      >
        {children}
      </ErrorState>
    </div>
  );
}
