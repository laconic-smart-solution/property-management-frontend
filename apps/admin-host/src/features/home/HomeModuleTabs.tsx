import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  LayoutGrid,
  Pin,
  Star,
} from "lucide-react";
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
import { PinnedDashboardSection } from "@/features/home/PinnedDashboardSection";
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

/** Key in `search` where selected module id lives (e.g. `?module=organizations`). */
const HOME_MODULE_PARAM = "module";

/**
 * Radix Tabs `value` cannot be empty string. When closing the detail view, we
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

export function HomeModuleTabs({
  modules: propModules,
}: {
  modules?: ModuleNavItem[];
}) {
  const reducedMotion = useReducedMotion();
  const hookModules = useHomeModuleTabs();
  const modules = propModules ?? hookModules;
  const summaries = useHomeModuleSummaries(modules.map((m) => m.moduleId));
  const { isFavorite, toggleFavorite } = useFavoriteModules();

  const favoriteModules = useMemo(
    () => modules.filter((m) => isFavorite(m.moduleId)),
    [modules, isFavorite],
  );

  const otherModules = useMemo(
    () => modules.filter((m) => !isFavorite(m.moduleId)),
    [modules, isFavorite],
  );

  const [isFavoritesOpen, setIsFavoritesOpen] = useState(false);
  const [isOtherOpen, setIsOtherOpen] = useState(true);
  const hasUserManuallyToggledFavoritesRef = useRef(false);

  // If there are 0 favorite modules, collapse by default; if user has favorites, keep open
  useEffect(() => {
    if (!hasUserManuallyToggledFavoritesRef.current) {
      setIsFavoritesOpen(favoriteModules.length > 0);
    }
  }, [favoriteModules.length]);

  const { allowedModules, isLoading: isAuthLoading } = useModuleAuthorization();
  const hasAnalyticsAccess = isModuleAllowed(allowedModules, ModuleId.Analytics);
  // "My Dashboard" tab hidden — this also hides the dashboard/modules pill
  // toggle and the floating side-arrow nav entirely, since everything below
  // already renders the modules-only view whenever this is false.
  const canShowDashboard = false;

  // Full-page Slide State: "dashboard" (Slide 1) vs "modules" (Slide 2)
  const [homeView, setHomeView] = useState<"dashboard" | "modules">("dashboard");
  const [slideDirection, setSlideDirection] = useState<number>(1);

  // If user does not have access to Analytics & Report module, enforce "modules" view
  useEffect(() => {
    if (!isAuthLoading && !hasAnalyticsAccess && homeView === "dashboard") {
      setHomeView("modules");
    }
  }, [isAuthLoading, hasAnalyticsAccess, homeView]);

  const goToModules = () => {
    setSlideDirection(1);
    setHomeView("modules");
    scrollAdminMainToTop("smooth", HOME_SCROLL_MS);
  };

  const goToDashboard = () => {
    if (!canShowDashboard) return;
    setSlideDirection(-1);
    setHomeView("dashboard");
    scrollAdminMainToTop("smooth", HOME_SCROLL_MS);
  };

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
    // `modules` is [] while module authorization is still loading (see
    // useHomeModuleTabs above), which would otherwise make a just-loaded
    // page look like `moduleParam` refers to a module that doesn't exist —
    // wiping it from the URL before permissions have even resolved. Wait
    // for loading to finish before treating the param as invalid.
    if (isAuthLoading) return;
    if (moduleParam && !activeModuleId) setModuleParam("");
  }, [moduleParam, activeModuleId, setModuleParam, isAuthLoading]);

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
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <LayoutGrid className="mb-4 size-12 text-muted-foreground/40" />
        <p className="text-sm font-medium text-foreground">No modules available</p>
        <p className="mt-1 text-xs text-muted-foreground">
          You don't have access to any modules yet. Contact your administrator.
        </p>
      </div>
    );
  }

  const motionInitial = reducedMotion ? false : "hidden";
  const cardGridInitial = reducedMotion
    ? HOME_CARD_GRID_ENTRANCE.animate
    : HOME_CARD_GRID_ENTRANCE.initial;
  const cardGridAnimate = HOME_CARD_GRID_ENTRANCE.animate;
  const motionExit = reducedMotion ? undefined : "exit";

  const renderModuleCardItem = (
    item: ModuleNavItem,
    index: number,
    isFav: boolean,
  ) => {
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
                  if (!isFav) {
                    setIsFavoritesOpen(true);
                  }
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
    <div className="relative w-full min-w-0">
      {/* Minimalist Floating Navigation: Go to Modules (Only if user has Analytics permission) */}
      {showCardGrid && canShowDashboard && homeView === "dashboard" ? (
        <div className="fixed right-3 top-1/2 z-40 -translate-y-1/2 sm:right-5">
          <TooltipProvider delayDuration={150}>
            <Tooltip>
              <TooltipTrigger asChild>
                <motion.button
                  type="button"
                  onClick={goToModules}
                  initial={{ opacity: 0, x: 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 15 }}
                  whileHover={{ x: 3 }}
                  whileTap={{ scale: 0.95 }}
                  className="group flex cursor-pointer items-center gap-1.5 p-2 text-stone-400 select-none transition-colors hover:text-stone-900"
                  aria-label="Go to Modules"
                >
                  <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 transition-colors group-hover:text-amber-700 [writing-mode:vertical-lr]">
                    Modules
                  </span>
                  <ArrowRight
                    className="size-4.5 text-stone-400 transition-all group-hover:translate-x-1 group-hover:text-amber-700"
                    strokeWidth={2.2}
                  />
                </motion.button>
              </TooltipTrigger>
              <TooltipContent side="left" className="text-xs font-medium">
                Go to Modules (→)
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      ) : null}

      {/* Minimalist Floating Navigation: Back to Dashboard (Only if user has Analytics permission) */}
      {showCardGrid && canShowDashboard && homeView === "modules" ? (
        <div className="fixed left-3 top-1/2 z-40 -translate-y-1/2 sm:left-5">
          <TooltipProvider delayDuration={150}>
            <Tooltip>
              <TooltipTrigger asChild>
                <motion.button
                  type="button"
                  onClick={goToDashboard}
                  initial={{ opacity: 0, x: -15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -15 }}
                  whileHover={{ x: -3 }}
                  whileTap={{ scale: 0.95 }}
                  className="group flex cursor-pointer items-center gap-1.5 p-2 text-stone-400 select-none transition-colors hover:text-stone-900"
                  aria-label="Back to My Dashboard"
                >
                  <ArrowLeft
                    className="size-4.5 text-stone-400 transition-all group-hover:-translate-x-1 group-hover:text-amber-700"
                    strokeWidth={2.2}
                  />
                  <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 transition-colors group-hover:text-amber-700 [writing-mode:vertical-lr]">
                    Dashboard
                  </span>
                </motion.button>
              </TooltipTrigger>
              <TooltipContent side="right" className="text-xs font-medium">
                Back to My Dashboard (←)
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      ) : null}

      {/* Floating rounded small button pointing upward in the middle of the page */}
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
                      "flex size-10 items-center justify-center rounded-full cursor-pointer",
                      "border border-border/80 bg-card/95 text-foreground shadow-lg backdrop-blur-md",
                      "transition-all hover:scale-110 hover:bg-secondary hover:text-foreground",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    )}
                    onClick={handleShowCardGrid}
                  >
                    <motion.span
                      className="flex"
                      animate={reducedMotion ? undefined : { y: [0, -4, 0] }}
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
                  className="border border-border/80 bg-card text-center text-xs text-foreground shadow-md"
                >
                  <p className="font-medium">Back to all modules</p>
                  <p className="text-muted-foreground">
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
              className="space-y-4"
            >
              {canShowDashboard ? (
                <>
                  {/* Top View Indicator & Switcher */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200/80 pb-3">
                    <div className="inline-flex items-center rounded-full border border-stone-200/90 bg-stone-100/90 p-1 shadow-2xs">
                      <button
                        type="button"
                        onClick={goToDashboard}
                        className={cn(
                          "flex cursor-pointer items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition-all",
                          homeView === "dashboard"
                            ? "bg-white text-stone-900 shadow-sm ring-1 ring-black/5"
                            : "text-stone-500 hover:text-stone-800",
                        )}
                      >
                        <Pin className="size-3.5 text-amber-600" />
                        <span>My Dashboard</span>
                      </button>
                      <button
                        type="button"
                        onClick={goToModules}
                        className={cn(
                          "flex cursor-pointer items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition-all",
                          homeView === "modules"
                            ? "bg-white text-stone-900 shadow-sm ring-1 ring-black/5"
                            : "text-stone-500 hover:text-stone-800",
                        )}
                      >
                        <LayoutGrid className="size-3.5 text-stone-600" />
                        <span>All Modules ({modules.length})</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={homeView === "dashboard" ? goToModules : goToDashboard}
                        className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-300/80 bg-amber-50/70 px-3 py-1.5 text-xs font-semibold text-amber-800 shadow-2xs transition-colors hover:bg-amber-100"
                      >
                        <span>
                          {homeView === "dashboard"
                            ? "Go to Modules →"
                            : "← Back to My Dashboard"}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Full-Page Carousel Slide Views (with lateral gutter padding) */}
                  <AnimatePresence mode="wait" custom={slideDirection} initial={false}>
                    {homeView === "dashboard" ? (
                      <motion.div
                        key="home-slide-dashboard"
                        custom={slideDirection}
                        variants={{
                          enter: (dir: number) => ({
                            x: dir > 0 ? 400 : -400,
                            opacity: 0,
                          }),
                          center: {
                            x: 0,
                            opacity: 1,
                            transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] },
                          },
                          exit: (dir: number) => ({
                            x: dir < 0 ? 400 : -400,
                            opacity: 0,
                            transition: { duration: 0.2, ease: "easeIn" },
                          }),
                        }}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        className="w-full px-1 sm:px-12 lg:px-14"
                      >
                        {/* Full Page Slide 1: My Dashboard */}
                        <PinnedDashboardSection />
                      </motion.div>
                    ) : (
                      <motion.div
                        key="home-slide-modules"
                        custom={slideDirection}
                        variants={{
                          enter: (dir: number) => ({
                            x: dir > 0 ? 400 : -400,
                            opacity: 0,
                          }),
                          center: {
                            x: 0,
                            opacity: 1,
                            transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] },
                          },
                          exit: (dir: number) => ({
                            x: dir < 0 ? 400 : -400,
                            opacity: 0,
                            transition: { duration: 0.2, ease: "easeIn" },
                          }),
                        }}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        className="w-full space-y-6 px-1 sm:px-12 lg:px-14"
                      >
                        {/* Full Page Slide 2: Favorite Modules + Other Modules */}
                        <HomeCollapsibleSection
                          id="favorite-modules"
                          title="Favorite Modules"
                          description="Your starred modules for quick access across devices"
                          icon={Star}
                          iconClassName="bg-amber-500/10 text-amber-500"
                          badgeClassName="bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold"
                          count={favoriteModules.length}
                          isOpen={isFavoritesOpen}
                          onToggle={() => {
                            hasUserManuallyToggledFavoritesRef.current = true;
                            setIsFavoritesOpen((prev) => !prev);
                          }}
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
                                <span className="font-medium text-foreground">
                                  Other Modules
                                </span>{" "}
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
                              "grid h-auto w-full grid-cols-1 items-stretch justify-start gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4",
                              "rounded-none border-0 bg-transparent p-0 shadow-none",
                            )}
                          >
                            {favoriteModules.map((item, index) =>
                              renderModuleCardItem(item, index, true),
                            )}
                          </HomeStaggerTabsList>
                        </HomeCollapsibleSection>

                        <div className="w-full space-y-4 pt-1">
                          <button
                            type="button"
                            id="section-toggle-other-modules"
                            aria-expanded={isOtherOpen}
                            aria-controls="section-content-other-modules"
                            onClick={() => setIsOtherOpen((prev) => !prev)}
                            className="group flex w-full items-center justify-between rounded-lg py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <div className="flex items-center gap-2.5">
                              <h2 className="text-lg font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary">
                                Other Modules
                              </h2>
                              <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
                                {otherModules.length}{" "}
                                {otherModules.length === 1 ? "module" : "modules"}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors group-hover:text-foreground">
                              <span>{isOtherOpen ? "Collapse" : "Expand"}</span>
                              <motion.span
                                animate={
                                  reducedMotion
                                    ? undefined
                                    : { rotate: isOtherOpen ? 180 : 0 }
                                }
                                transition={{ duration: 0.2, ease: "easeInOut" }}
                                className="flex size-7 items-center justify-center rounded-lg transition-colors group-hover:bg-muted"
                              >
                                <ChevronDown className="size-4.5" />
                              </motion.span>
                            </div>
                          </button>

                          <AnimatePresence initial={false}>
                            {isOtherOpen ? (
                              <motion.div
                                key="other-modules-content"
                                id="section-content-other-modules"
                                role="region"
                                aria-labelledby="section-toggle-other-modules"
                                initial={
                                  reducedMotion
                                    ? { opacity: 0 }
                                    : { opacity: 0, height: 0, overflow: "hidden" }
                                }
                                animate={
                                  reducedMotion
                                    ? { opacity: 1 }
                                    : { opacity: 1, height: "auto", overflow: "visible" }
                                }
                                exit={
                                  reducedMotion
                                    ? { opacity: 0 }
                                    : { opacity: 0, height: 0, overflow: "hidden" }
                                }
                                transition={{
                                  duration: 0.25,
                                  ease: [0.16, 1, 0.3, 1],
                                }}
                                className="space-y-6"
                              >
                                {otherModules.length === 0 ? (
                                  <div className="rounded-xl border border-dashed border-border/80 bg-card/40 p-6 text-center text-xs text-muted-foreground">
                                    All assigned modules have been pinned to your
                                    Favorites.
                                  </div>
                                ) : (
                                  <HomeStaggerTabsList
                                    variants={HOME_STAGGER_ORCHESTRATOR}
                                    initial={cardGridInitial}
                                    animate={cardGridAnimate}
                                    className={cn(
                                      "grid h-auto w-full grid-cols-1 items-stretch justify-start gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4",
                                      "rounded-none border-0 bg-transparent p-0 shadow-none",
                                    )}
                                  >
                                    {otherModules.map((item, index) =>
                                      renderModuleCardItem(item, index, false),
                                    )}
                                  </HomeStaggerTabsList>
                                )}
                              </motion.div>
                            ) : null}
                          </AnimatePresence>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </>
              ) : (
                /* User without Analytics permission: render only accessible Modules directly */
                <div className="w-full space-y-6">
                  {/* Favorite Modules */}
                  <HomeCollapsibleSection
                    id="favorite-modules"
                    title="Favorite Modules"
                    description="Your starred modules for quick access across devices"
                    icon={Star}
                    iconClassName="bg-amber-500/10 text-amber-500"
                    badgeClassName="bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold"
                    count={favoriteModules.length}
                    isOpen={isFavoritesOpen}
                    onToggle={() => {
                      hasUserManuallyToggledFavoritesRef.current = true;
                      setIsFavoritesOpen((prev) => !prev);
                    }}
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
                          <span className="font-medium text-foreground">
                            Other Modules
                          </span>{" "}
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
                        "grid h-auto w-full grid-cols-1 items-stretch justify-start gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4",
                        "rounded-none border-0 bg-transparent p-0 shadow-none",
                      )}
                    >
                      {favoriteModules.map((item, index) =>
                        renderModuleCardItem(item, index, true),
                      )}
                    </HomeStaggerTabsList>
                  </HomeCollapsibleSection>

                  {/* Other Modules */}
                  <div className="w-full space-y-4 pt-1">
                    <button
                      type="button"
                      id="section-toggle-other-modules"
                      aria-expanded={isOtherOpen}
                      aria-controls="section-content-other-modules"
                      onClick={() => setIsOtherOpen((prev) => !prev)}
                      className="group flex w-full items-center justify-between rounded-lg py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <div className="flex items-center gap-2.5">
                        <h2 className="text-lg font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary">
                          Other Modules
                        </h2>
                        <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
                          {otherModules.length}{" "}
                          {otherModules.length === 1 ? "module" : "modules"}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors group-hover:text-foreground">
                        <span>{isOtherOpen ? "Collapse" : "Expand"}</span>
                        <motion.span
                          animate={
                            reducedMotion
                              ? undefined
                              : { rotate: isOtherOpen ? 180 : 0 }
                          }
                          transition={{ duration: 0.2, ease: "easeInOut" }}
                          className="flex size-7 items-center justify-center rounded-lg transition-colors group-hover:bg-muted"
                        >
                          <ChevronDown className="size-4.5" />
                        </motion.span>
                      </div>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOtherOpen ? (
                        <motion.div
                          key="other-modules-content"
                          id="section-content-other-modules"
                          role="region"
                          aria-labelledby="section-toggle-other-modules"
                          initial={
                            reducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, height: 0, overflow: "hidden" }
                          }
                          animate={
                            reducedMotion
                              ? { opacity: 1 }
                              : { opacity: 1, height: "auto", overflow: "visible" }
                          }
                          exit={
                            reducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, height: 0, overflow: "hidden" }
                          }
                          transition={{
                            duration: 0.25,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className="space-y-6"
                        >
                          {otherModules.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-border/80 bg-card/40 p-6 text-center text-xs text-muted-foreground">
                              All assigned modules have been pinned to your
                              Favorites.
                            </div>
                          ) : (
                            <HomeStaggerTabsList
                              variants={HOME_STAGGER_ORCHESTRATOR}
                              initial={cardGridInitial}
                              animate={cardGridAnimate}
                              className={cn(
                                "grid h-auto w-full grid-cols-1 items-stretch justify-start gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4",
                                "rounded-none border-0 bg-transparent p-0 shadow-none",
                              )}
                            >
                              {otherModules.map((item, index) =>
                                renderModuleCardItem(item, index, false),
                              )}
                            </HomeStaggerTabsList>
                          )}
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                </div>
              )}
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
    </div>
  );
}
