import * as React from "react";
import { ErrorState } from "./error-state";

export type ErrorBoundaryFallbackRender = (
  error: Error,
  reset: () => void,
) => React.ReactNode;

export type ErrorBoundaryProps = {
  children: React.ReactNode;
  /** Custom fallback UI. Receives the error and a reset callback. */
  fallback?: React.ReactNode | ErrorBoundaryFallbackRender;
  title?: string;
  description?: string;
  onError?: (error: Error, info: React.ErrorInfo) => void;
};

type ErrorBoundaryState = {
  error: Error | null;
};

/**
 * Catches render errors in the subtree and shows {@link ErrorState} (or a custom fallback).
 * Prefer wrapping route `<Outlet />` so the shell chrome stays visible.
 */
export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    this.props.onError?.(error, info);
  }

  reset = () => {
    this.setState({ error: null });
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    const { fallback, title, description } = this.props;
    if (typeof fallback === "function") {
      return fallback(error, this.reset);
    }
    if (fallback != null) return fallback;

    return (
      <ErrorState
        title={title ?? "Something went wrong"}
        description={
          description ??
          (error.message || "An unexpected error occurred. Try again or go back.")
        }
        onRetry={this.reset}
      />
    );
  }
}
