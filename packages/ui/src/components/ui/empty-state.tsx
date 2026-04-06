import type { LucideIcon } from "lucide-react";
import { Inbox } from "lucide-react";
import * as React from "react";
import { cn } from "../../lib/utils";

export type EmptyStateProps = Omit<React.ComponentPropsWithoutRef<"div">, "title"> & {
  title: string;
  description?: string;
  /** Defaults to {@link Inbox} when omitted. */
  icon?: LucideIcon;
  /** `default`: prominent block. `compact`: tables, dialogs, dense layouts. */
  size?: "default" | "compact";
};

const sizeConfig = {
  default: {
    container: "px-6 py-12",
    iconShell: "mb-4 rounded-full bg-stone-100 p-4 text-stone-500",
    iconClass: "size-8",
    titleClass: "text-lg font-semibold text-stone-900",
    descClass: "mt-2 max-w-md text-sm text-stone-500",
  },
  compact: {
    container: "px-4 py-8",
    iconShell: "mb-3 rounded-full bg-stone-100 p-3 text-stone-500",
    iconClass: "size-6",
    titleClass: "text-base font-semibold text-stone-900",
    descClass: "mt-1.5 max-w-sm text-sm text-stone-500",
  },
} as const;

/**
 * Icon + title + optional description. No primary action — place buttons in the parent layout when needed.
 */
export function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  size = "default",
  className,
  ...props
}: EmptyStateProps) {
  const s = sizeConfig[size];
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-dashed border-stone-200 bg-white text-center",
        s.container,
        className,
      )}
      {...props}
    >
      <span className={s.iconShell} aria-hidden>
        <Icon className={s.iconClass} />
      </span>
      <h3 className={s.titleClass}>{title}</h3>
      {description ? <p className={s.descClass}>{description}</p> : null}
    </div>
  );
}
