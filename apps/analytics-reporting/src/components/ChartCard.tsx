import type { ReactNode } from "react";
import { Pin } from "lucide-react";
import { cn, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@repo/ui";
import { usePinnedAnalytics } from "../shared/hooks/usePinnedAnalytics";

type ChartCardProps = {
  widgetId?: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
};

export function ChartCard({
  widgetId,
  title,
  subtitle,
  children,
  action,
  className,
}: ChartCardProps) {
  const { isPinned, togglePin } = usePinnedAnalytics();
  const pinned = widgetId ? isPinned(widgetId) : false;

  return (
    <div className={cn("group rounded-xl border border-stone-200 bg-white transition-all hover:shadow-sm", className)}>
      <div className="flex items-center justify-between border-b border-stone-100 px-5 py-3.5">
        <div>
          <h3 className="text-sm font-medium text-stone-900">{title}</h3>
          {subtitle ? <p className="mt-0.5 text-xs text-stone-500">{subtitle}</p> : null}
        </div>
        <div className="flex items-center gap-2">
          {action}
          {widgetId ? (
            <TooltipProvider delayDuration={150}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePin(widgetId);
                    }}
                    className={cn(
                      "flex size-7 items-center justify-center rounded-lg transition-colors",
                      pinned
                        ? "bg-amber-100 text-amber-800 shadow-sm"
                        : "text-stone-300 opacity-0 group-hover:opacity-100 hover:bg-stone-100 hover:text-stone-600",
                    )}
                    aria-label={pinned ? "Unpin from home" : "Pin to home"}
                  >
                    <Pin className={cn("size-3.5", pinned && "fill-current")} />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="text-xs">
                  {pinned ? "Unpin from Home dashboard" : "Pin to Home dashboard"}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          ) : null}
        </div>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}
