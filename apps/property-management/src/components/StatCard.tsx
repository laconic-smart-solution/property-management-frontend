import type { LucideIcon } from "lucide-react";
import { cn } from "@property-management/lib/cn";

export function StatCard({
  label,
  value,
  icon: Icon,
  className,
}: {
  label: string;
  value: React.ReactNode;
  icon?: LucideIcon;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border border-stone-200/80 bg-white p-4 shadow-sm",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-stone-500">{label}</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-stone-900">
            {value}
          </p>
        </div>
        {Icon ? (
          <span className="rounded-md bg-primary/10 p-2 text-primary">
            <Icon className="size-5" aria-hidden />
          </span>
        ) : null}
      </div>
    </div>
  );
}
