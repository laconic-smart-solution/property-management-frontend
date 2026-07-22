import { Suspense, lazy, useEffect, useMemo } from "react";
import { LayoutGrid } from "lucide-react";
import {
  AnimatePresence,
  Button,
  Tabs,
  TabsContent,
  cn,
  motion,
  useReducedMotion,
} from "@repo/ui";
import { useUrlQueryParam } from "@repo/hooks";
import { useAuthStore } from "@repo/auth-ui";
import {
  MODULE_NAV_ITEMS,
  ModuleId,
  isModuleAllowed,
  useModuleAuthorization,
  type ModuleNavItem,
} from "@/modules";
import { HomeModuleTabFallback } from "@/features/home/HomeModuleTabFallback";
import { HomeModuleSummaryCard } from "@/features/home/HomeModuleSummaryCard";
import {
  HOME_CARD_GRID_ENTRANCE,
  HOME_CONTENT_SECTION,
  HOME_DETAIL_PANEL,
  HOME_GRID_SECTION,
  HOME_SCROLL_MS,
  HOME_STAGGER_ITEM_INDEXED,
  HOME_STAGGER_ORCHESTRATOR,
} from "@/features/home/home-motion";
import {
  HomeStaggerTabsList,
  HomeStaggerTabsTrigger,
} from "@/features/home/HomeStagger";
import { useHomeModuleSummaries } from "@/features/home/use-home-module-summaries";
import { scrollAdminMainToTop } from "@/lib/scroll-admin-main";

const HomeModuleTabPanel = lazy(async () => {
  const m = await import("@/features/home/HomeModuleTabPanel");
  return { default: m.HomeModuleTabPanel };
});

/** URL query key for the active home module tab (`/home?module=property-management`). */
const HOME_MODULE_PARAM = "module";

function useHomeModuleTabs(): ModuleNavItem[] {
  const { allowedModules, isLoading } = useModuleAuthorization();
  const isAdmin = useAuthStore((s) => s.user?.role === "admin");

  return useMemo(() => {
    if (isLoading) return [];

    return MODULE_NAV_ITEMS.filter((item) => {
      if (!isModuleAllowed(allowedModules, item.moduleId)) return false;
      if (!isAdmin && item.moduleId === ModuleId.Organizations) return false;
      return true;
    });
  }, [allowedModules, isAdmin, isLoading]);
}

export function HomeModuleTabs() {
  const reducedMotion = useReducedMotion();
  const modules = useHomeModuleTabs();
  const moduleIds = useMemo(
    () => modules.map((m) => m.moduleId),
    [modules],
  );
  const summaries = useHomeModuleSummaries(moduleIds);

  const [moduleParam, setModuleParam] = useUrlQueryParam(HOME_MODULE_PARAM, "", {
    replace: true,
    resetParamsOnChange: [],
    preventScrollReset: true,
  });

  const activeModuleId = useMemo(() => {
    if (!moduleParam) return "";
    if (modules.some((m) => m.moduleId === moduleParam)) return moduleParam;
    return "";
  }, [modules, moduleParam]);

  const showCardGrid = !activeModuleId;
  const activeModule = activeModuleId
    ? modules.find((m) => m.moduleId === activeModuleId)
    : undefined;
  const activeState = activeModule
    ? summaries[activeModule.moduleId]
    : undefined;

  useEffect(() => {
    if (moduleParam && !activeModuleId) setModuleParam("");
  }, [moduleParam, activeModuleId, setModuleParam]);

  const handleModuleChange = (next: string) => {
    if (!next || next === activeModuleId) return;
    setModuleParam(next);
    scrollAdminMainToTop("smooth", HOME_SCROLL_MS);
  };

  const handleShowCardGrid = () => {
    if (!activeModuleId) return;
    setModuleParam("");
    scrollAdminMainToTop("smooth", HOME_SCROLL_MS);
  };

  if (modules.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground shadow-sm">
        No modules are assigned to your account.
      </div>
    );
  }

  const cardGridInitial = reducedMotion
    ? HOME_CARD_GRID_ENTRANCE.animate
    : HOME_CARD_GRID_ENTRANCE.initial;
  const cardGridAnimate = HOME_CARD_GRID_ENTRANCE.animate;
  const motionInitial = reducedMotion ? false : "hidden";
  const motionExit = reducedMotion ? undefined : "exit";

  return (
    <Tabs
      value={activeModuleId || undefined}
      onValueChange={handleModuleChange}
      className="w-full min-w-0"
    >
      <AnimatePresence mode="wait">
        {showCardGrid ? (
          <motion.div
            key="home-module-grid"
            variants={HOME_GRID_SECTION}
            initial={motionInitial}
            animate="visible"
            exit={motionExit}
          >
            <HomeStaggerTabsList
              variants={HOME_STAGGER_ORCHESTRATOR}
              initial={cardGridInitial}
              animate={cardGridAnimate}
              className={cn(
                "grid h-auto w-full grid-cols-4 items-stretch justify-start gap-3",
                "rounded-none border-0 bg-transparent p-0 shadow-none",
              )}
            >
              {modules.map((item, index) => {
                const state = summaries[item.moduleId];
                return (
                  <HomeStaggerTabsTrigger
                    key={item.moduleId}
                    value={item.moduleId}
                    custom={index}
                    variants={HOME_STAGGER_ITEM_INDEXED}
                    whileTap={
                      reducedMotion
                        ? undefined
                        : {
                            scale: 0.985,
                            transition: { duration: 0.08, ease: "easeOut" },
                          }
                    }
                    className={cn(
                      "h-auto flex-1 basis-[min(100%,16rem)] items-stretch justify-stretch p-0",
                      "rounded-xl border-0 bg-transparent shadow-none",
                      "ring-offset-background focus-visible:ring-2 focus-visible:ring-ring",
                      "data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none",
                    )}
                  >
                    <HomeModuleSummaryCard
                      module={item}
                      summary={state?.summary}
                      isOptimistic={state?.isOptimistic}
                      isFetching={state?.isFetching}
                    />
                  </HomeStaggerTabsTrigger>
                );
              })}
            </HomeStaggerTabsList>
          </motion.div>
        ) : activeModule ? (
          <motion.div
            key="home-module-content"
            variants={HOME_CONTENT_SECTION}
            initial={motionInitial}
            animate="visible"
            exit={motionExit}
          >
            <div className="mb-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={handleShowCardGrid}
              >
                <LayoutGrid className="size-4" aria-hidden />
                All modules
              </Button>
            </div>

            <TabsContent
              value={activeModule.moduleId}
              className="mt-0 focus-visible:ring-0"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeModule.moduleId}
                  variants={HOME_DETAIL_PANEL}
                  initial={motionInitial}
                  animate="visible"
                  exit={motionExit}
                >
                  <Suspense fallback={<HomeModuleTabFallback />}>
                    <HomeModuleTabPanel
                      module={activeModule}
                      summary={activeState?.summary}
                    />
                  </Suspense>
                </motion.div>
              </AnimatePresence>
            </TabsContent>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </Tabs>
  );
}
