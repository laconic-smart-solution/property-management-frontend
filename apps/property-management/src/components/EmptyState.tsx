import { Button } from "@repo/ui";
import type { LucideIcon } from "lucide-react";
import { cn } from "@property-management/lib/cn";

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-dashed border-stone-200 bg-white px-6 py-16 text-center",
        className,
      )}
    >
      {Icon ? (
        <span className="mb-4 rounded-full bg-stone-100 p-4 text-stone-500">
          <Icon className="size-8" aria-hidden />
        </span>
      ) : null}
      <h3 className="text-lg font-semibold text-stone-900">{title}</h3>
      {description ? (
        <p className="mt-2 max-w-md text-sm text-stone-500">{description}</p>
      ) : null}
      {actionLabel && onAction ? (
        <Button type="button" className="mt-6" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}
