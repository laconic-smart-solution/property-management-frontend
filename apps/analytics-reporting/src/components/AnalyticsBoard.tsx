import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { Pin } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, cn } from "@repo/ui";
import { usePinnedAnalytics } from "../shared/hooks/usePinnedAnalytics";

type AnalyticsBoardProps = {
  widgetId?: string;
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  iconBgColor?: string;
  iconColor?: string;
  actionText?: string;
  actionHref?: string;
  children: ReactNode;
  className?: string;
};

export function AnalyticsBoard({
  widgetId,
  title,
  subtitle,
  icon: Icon,
  iconBgColor = "bg-amber-500/10",
  iconColor = "text-amber-600",
  actionText,
  actionHref,
  children,
  className,
}: AnalyticsBoardProps) {
  const { isPinned, togglePin } = usePinnedAnalytics();
  const pinned = widgetId ? isPinned(widgetId) : false;

  return (
    <div
      className={cn(
        "group relative rounded-xl border border-stone-200 bg-white p-4 transition-all hover:shadow-sm",
        className,
      )}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {Icon ? (
            <div className={cn("flex size-8 items-center justify-center rounded-lg", iconBgColor)}>
              <Icon className={cn("size-4", iconColor)} />
            </div>
          ) : null}
          <div>
            <h3 className="text-sm font-semibold text-stone-900">{title}</h3>
            {subtitle ? <p className="text-xs text-stone-500">{subtitle}</p> : null}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {actionText && actionHref ? (
            <Link
              to={actionHref}
              className="text-xs font-medium text-amber-700 hover:text-amber-900"
            >
              {actionText}
            </Link>
          ) : null}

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
                    aria-label={pinned ? "Unpin whole board from home" : "Pin whole board to home"}
                  >
                    <Pin className={cn("size-3.5", pinned && "fill-current")} />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="text-xs">
                  {pinned
                    ? "Unpin whole board from Home dashboard"
                    : "Pin whole board to Home dashboard"}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          ) : null}
        </div>
      </div>

      {children}
    </div>
  );
}
