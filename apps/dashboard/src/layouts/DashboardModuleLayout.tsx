import { useRef } from "react";
import { Outlet } from "react-router-dom";
import { cn, useReducedMotion } from "@repo/ui";
import { DashboardTabs } from "@dashboard/components/DashboardTabs";
import { useRevealAtScrollTop } from "@dashboard/lib/use-reveal-at-scroll-top";
import { DashboardQueryProvider } from "@dashboard/shared/providers/DashboardQueryProvider";

export function DashboardModuleLayout() {
  const reducedMotion = useReducedMotion();
  const headerRef = useRef<HTMLDivElement>(null);
  const tabsRevealed = useRevealAtScrollTop(headerRef);

  return (
    <DashboardQueryProvider>
      <div ref={headerRef} className="flex flex-col gap-5">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-stone-900">Dashboard</h1>
          {/* <div
            className={cn(
              "grid",
              tabsRevealed ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
              !reducedMotion &&
                "transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
            )}
            aria-hidden={!tabsRevealed}
          >
            <div
              className={cn("min-h-0 overflow-hidden", !tabsRevealed && "pointer-events-none")}
              {...(!tabsRevealed ? { inert: true } : {})}
            >
              <DashboardTabs />
            </div>
          </div> */}
        </div>
        <Outlet />
      </div>
    </DashboardQueryProvider>
  );
}
