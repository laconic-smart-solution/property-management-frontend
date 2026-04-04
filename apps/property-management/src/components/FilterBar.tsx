import { X } from "lucide-react";
import { cn } from "@property-management/lib/cn";

export type FilterChip = { id: string; label: string; onRemove: () => void };

export function FilterBar({
  left,
  right,
  chips,
  className,
}: {
  left?: React.ReactNode;
  right?: React.ReactNode;
  chips?: FilterChip[];
  className?: string;
}) {
  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          {left}
        </div>
        {right ? (
          <div className="flex flex-shrink-0 items-center justify-end gap-2">
            {right}
          </div>
        ) : null}
      </div>
      {chips && chips.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {chips.map((c) => (
            <span
              key={c.id}
              className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 shadow-sm"
            >
              {c.label}
              <button
                type="button"
                className="rounded-full p-0.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                aria-label={`Remove filter ${c.label}`}
                onClick={c.onRemove}
              >
                <X className="size-3.5" />
              </button>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
