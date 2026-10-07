import { useRef } from "react";
import { Outlet } from "react-router-dom";
import { cn, useReducedMotion } from "@repo/ui";
import { WorkspaceTabs } from "@workspace/components/WorkspaceTabs";
import { useRevealAtScrollTop } from "@workspace/lib/use-reveal-at-scroll-top";
import { WorkspaceQueryProvider } from "@workspace/shared/providers/WorkspaceQueryProvider";

export function WorkspaceModuleLayout() {
  const reducedMotion = useReducedMotion();
  const headerRef = useRef<HTMLDivElement>(null);
  const tabsRevealed = useRevealAtScrollTop(headerRef);

  return (
    <WorkspaceQueryProvider>
      <div ref={headerRef} className="flex flex-col gap-5">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-stone-900">My workspace</h1>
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
              <WorkspaceTabs />
            </div>
          </div> */}
        </div>
        <Outlet />
      </div>
    </WorkspaceQueryProvider>
  );
}
