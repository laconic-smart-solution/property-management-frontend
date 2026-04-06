import type { LucideIcon } from "lucide-react";
import { AlertCircle } from "lucide-react";
import * as React from "react";
import { cn } from "../../lib/utils";
import { Button } from "./button";

export type ErrorStateProps = Omit<React.ComponentPropsWithoutRef<"div">, "title"> & {
  title: string;
  description?: string;
  icon?: LucideIcon;
  /**
   * `destructive`: failed requests / server errors (assertive alert).
   * `muted`: missing resources, invalid IDs, navigation issues.
   */
  variant?: "destructive" | "muted";
  onRetry?: () => void;
  retryLabel?: string;
  /** e.g. links back to a safe route */
  children?: React.ReactNode;
};

const variantStyles = {
  destructive: {
    container: "border-red-200 bg-red-50/90 text-red-950",
    iconWrap: "bg-red-100/80",
    icon: "text-red-600",
  },
  muted: {
    container: "border-stone-200 bg-white text-stone-700",
    iconWrap: "bg-stone-100",
    icon: "text-stone-500",
  },
} as const;

/**
 * Failure / not-found messaging with optional retry. Use `children` for secondary actions (links).
 */
export function ErrorState({
  title,
  description,
  icon: Icon = AlertCircle,
  variant = "destructive",
  onRetry,
  retryLabel = "Try again",
  children,
  className,
  ...props
}: ErrorStateProps) {
  const vs = variantStyles[variant];
  return (
    <div
      role={variant === "destructive" ? "alert" : "status"}
      aria-live={variant === "destructive" ? "assertive" : "polite"}
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-lg border px-6 py-10 text-center",
        vs.container,
        className,
      )}
      {...props}
    >
      <span
        className={cn("rounded-full p-3 ring-1 ring-black/5", vs.iconWrap)}
        aria-hidden
      >
        <Icon className={cn("size-10", vs.icon)} />
      </span>
      <div className="space-y-2">
        <h3 className="text-lg font-semibold">{title}</h3>
        {description ? (
          <p className="max-w-md text-sm opacity-90">{description}</p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {onRetry ? (
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            {retryLabel}
          </Button>
        ) : null}
        {children}
      </div>
    </div>
  );
}
