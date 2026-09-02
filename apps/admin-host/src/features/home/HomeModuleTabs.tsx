import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { ArrowUp, LayoutGrid, Star } from "lucide-react";
import {
  AnimatePresence,
  Tabs,
  TabsContent,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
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
import { HomeCollapsibleSection } from "@/features/home/HomeCollapsibleSection";
import { useFavoriteModules } from "@/features/home/useFavoriteModules";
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

/**
 * Radix Tabs always keeps a selection. When the card grid is shown we must still
 * pass a controlled value that matches no trigger — otherwise clearing the
 * module param leaves the previous tab "selected" and re-clicking it is a no-op.
 */
const HOME_TABS_NONE = "__home-none__";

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

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest("input, textarea, select, [contenteditable=true]"),
  );
}

export function HomeModuleTabs() {
  const reducedMotion = useReducedMotion();
  const modules = useHomeModuleTabs();
  const moduleIds = useMemo(
    () => modules.map((m) => m.moduleId),
    [modules],
  );
  const summaries = useHomeModuleSummaries(moduleIds);
  const { isFavorite, toggleFavorite } = useFavoriteModules();

  const [isFavoritesOpen, setIsFavoritesOpen] = useState(true);
  const [isOtherOpen, setIsOtherOpen] = useState(true);

  const favoriteModules = useMemo(
    () => modules.filter((m) => isFavorite(m.moduleId)),
    [modules, isFavorite],
  );

  const otherModules = useMemo(
    () => modules.filter((m) => !isFavorite(m.moduleId)),
    [modules, isFavorite],
  );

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
    if (!next || next === HOME_TABS_NONE || next === activeModuleId) return;
    setModuleParam(next);
    scrollAdminMainToTop("smooth", HOME_SCROLL_MS);
  };

  const handleShowCardGrid = () => {
    if (!activeModuleId) return;
    setModuleParam("");
    scrollAdminMainToTop("smooth", HOME_SCROLL_MS);
  };

  useEffect(() => {
    if (!activeModuleId) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "q" && event.key !== "Q") return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;
      event.preventDefault();
      setModuleParam("");
      scrollAdminMainToTop("smooth", HOME_SCROLL_MS);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeModuleId, setModuleParam]);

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

  const renderModuleCardItem = (item: ModuleNavItem, index: number, isFav: boolean) => {
    const state = summaries[item.moduleId];

    return (
      <div key={item.moduleId} className="group/card relative flex h-full min-w-0">
        <HomeStaggerTabsTrigger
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
            "h-auto w-full flex-1 items-stretch justify-stretch p-0 text-left",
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
            hasFavoriteAction
          />
        </HomeStaggerTabsTrigger>

        {/* Dedicated Star Toggle Button: Positioned on top, outside TabsTrigger with full pointer isolation */}
        <TooltipProvider delayDuration={200}>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label={
                  isFav
                    ? `Remove ${item.label} from favorites`
                    : `Add ${item.label} to favorites`
                }
                onPointerDown={(e) => {
                  e.stopPropagation();
                }}
                onMouseDown={(e) => {
                  e.stopPropagation();
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  toggleFavorite(item.moduleId);
                }}
                className={cn(
                  "absolute top-3 right-3 z-20 flex size-8 items-center justify-center rounded-lg transition-all",
                  "hover:bg-amber-500/10 active:scale-90",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500",
                  isFav
                    ? "text-amber-500 opacity-100"
                    : "text-muted-foreground/35 opacity-70 group-hover/card:opacity-100 hover:text-amber-500",
                )}
              >
                <Star
                  className={cn(
                    "size-4 transition-transform duration-150",
                    isFav
                      ? "fill-amber-400 text-amber-500 scale-105"
                      : "fill-transparent hover:scale-110",
                  )}
                />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top" className="text-xs">
              {isFav ? "Remove from favorites" : "Add to favorites"}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    );
  };

  return (
    <>
      <AnimatePresence>
        {activeModule ? (
          <motion.div
            key="home-back-to-modules"
            className="fixed left-1/2 top-20 z-40 -translate-x-1/2"
            initial={reducedMotion ? false : { opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, scale: 0.9 }}
            transition={{ duration: reducedMotion ? 0 : 0.2 }}
          >
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label="Back to modules (Q)"
                    className={cn(
                      "flex size-10 items-center justify-center rounded-full",
                      "bg-secondary text-secondary-foreground shadow-md",
                      "hover:bg-secondary/80",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    )}
                    onClick={handleShowCardGrid}
                  >
                    <motion.span
                      className="flex"
                      animate={reducedMotion ? undefined : { y: [0, -6, 0] }}
                      transition={
                        reducedMotion
                          ? undefined
                          : {
                              duration: 1.2,
                              repeat: Infinity,
                              ease: "easeInOut",
                            }
                      }
                    >
                      <ArrowUp
                        className="size-5"
                        aria-hidden
                        strokeWidth={2.25}
                      />
                    </motion.span>
                  </button>
                </TooltipTrigger>
                <TooltipContent
                  side="bottom"
                  className="bg-destructive text-center text-destructive-foreground [&_svg]:fill-destructive"
                >
                  <p className="font-medium">Back to all modules</p>
                  <p className="text-destructive-foreground/80">
                    Closes this view and returns to the module cards. Shortcut: Q
                  </p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <Tabs
        value={activeModuleId || HOME_TABS_NONE}
        onValueChange={handleModuleChange}
        className="w-full min-w-0 overflow-hidden"
      >
        <AnimatePresence mode="wait" initial={false}>
          {showCardGrid ? (
            <motion.div
              key="home-module-grid"
              variants={HOME_GRID_SECTION}
              initial={motionInitial}
              animate="visible"
              exit={motionExit}
              className="space-y-6"
            >
              {/* Section 1: Favorite Modules (Expanded by default) */}
              <HomeCollapsibleSection
                id="favorite-modules"
                title="Favorite Modules"
                description="Your starred modules for quick access across devices"
                icon={Star}
                iconClassName="bg-amber-500/10 text-amber-500"
                badgeClassName="bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold"
                count={favoriteModules.length}
                isOpen={isFavoritesOpen}
                onToggle={() => setIsFavoritesOpen((prev) => !prev)}
                emptyState={
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-card/40 p-8 text-center backdrop-blur-sm">
                    <div className="flex size-10 items-center justify-center rounded-full bg-amber-500/10 text-amber-500">
                      <Star className="size-5" />
                    </div>
                    <p className="mt-2.5 text-sm font-semibold text-foreground">
                      No favorite modules yet
                    </p>
                    <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
                      Click the star icon on any module in the{" "}
                      <span className="font-medium text-foreground">Other Modules</span>{" "}
                      section below to pin it here.
                    </p>
                  </div>
                }
              >
                <HomeStaggerTabsList
                  variants={HOME_STAGGER_ORCHESTRATOR}
                  initial={cardGridInitial}
                  animate={cardGridAnimate}
                  className={cn(
                    "grid h-auto w-full grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 items-stretch justify-start gap-3",
                    "rounded-none border-0 bg-transparent p-0 shadow-none",
                  )}
                >
                  {favoriteModules.map((item, index) =>
                    renderModuleCardItem(item, index, true),
                  )}
                </HomeStaggerTabsList>
              </HomeCollapsibleSection>

              {/* Section 2: Other Modules (Expanded by default) */}
              <HomeCollapsibleSection
                id="other-modules"
                title="Other Modules"
                description="All other modules available in your organization"
                icon={LayoutGrid}
                iconClassName="bg-primary/10 text-primary"
                count={otherModules.length}
                isOpen={isOtherOpen}
                onToggle={() => setIsOtherOpen((prev) => !prev)}
                emptyState={
                  <div className="rounded-xl border border-dashed border-border/80 bg-card/40 p-6 text-center text-xs text-muted-foreground">
                    All assigned modules have been pinned to your Favorites.
                  </div>
                }
              >
                <HomeStaggerTabsList
                  variants={HOME_STAGGER_ORCHESTRATOR}
                  initial={cardGridInitial}
                  animate={cardGridAnimate}
                  className={cn(
                    "grid h-auto w-full grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 items-stretch justify-start gap-3",
                    "rounded-none border-0 bg-transparent p-0 shadow-none",
                  )}
                >
                  {otherModules.map((item, index) =>
                    renderModuleCardItem(item, index, false),
                  )}
                </HomeStaggerTabsList>
              </HomeCollapsibleSection>
            </motion.div>
          ) : activeModule ? (
            <motion.div
              key="home-module-content"
              variants={HOME_CONTENT_SECTION}
              initial={motionInitial}
              animate="visible"
              exit={motionExit}
            >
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
    </>
  );
}
