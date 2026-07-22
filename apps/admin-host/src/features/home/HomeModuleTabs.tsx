import {
  Suspense,
  lazy,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  cn,
} from "@repo/ui";
import { useUrlQueryParam } from "@repo/hooks";
import { readSessionFromCookies } from "@repo/auth-shared";
import {
  MODULE_NAV_ITEMS,
  ModuleId,
  isModuleAllowed,
  useModuleAuthorization,
  type ModuleNavItem,
} from "@/modules";
import { HomeModuleTabFallback } from "@/features/home/HomeModuleTabFallback";
import { HomeModuleSummaryCard } from "@/features/home/HomeModuleSummaryCard";
import { useHomeModuleSummaries } from "@/features/home/use-home-module-summaries";
import { focusAndScrollAdminMainToElement } from "@/lib/scroll-admin-main";

const HomeModuleTabPanel = lazy(async () => {
  const m = await import("@/features/home/HomeModuleTabPanel");
  return { default: m.HomeModuleTabPanel };
});

/** URL query key for the active home module tab (`/home?module=property-management`). */
const HOME_MODULE_PARAM = "module";

/** Focus flash duration — keep in sync with `.home-detail-focus-flash` in index.css. */
const DETAIL_FOCUS_MS = 560;

function useHomeModuleTabs(): ModuleNavItem[] {
  const { allowedModules, isLoading } = useModuleAuthorization();
  const session = useMemo(() => readSessionFromCookies(), []);
  const isAdmin = session?.user?.role === "admin";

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
  const modules = useHomeModuleTabs();
  const moduleIds = useMemo(
    () => modules.map((m) => m.moduleId),
    [modules],
  );
  const summaries = useHomeModuleSummaries(moduleIds);

  const [moduleParam, setModuleParam] = useUrlQueryParam(HOME_MODULE_PARAM, "", {
    replace: true,
    resetParamsOnChange: [],
    // Card selection must not reset `<main>` scroll — we scroll to the detail ourselves.
    preventScrollReset: true,
  });

  const activeModuleId = useMemo(() => {
    if (modules.length === 0) return "";
    if (modules.some((m) => m.moduleId === moduleParam)) return moduleParam;
    return modules[0]!.moduleId;
  }, [modules, moduleParam]);

  const detailRef = useRef<HTMLDivElement>(null);
  /** Set only from user tab changes — never from initial URL/module sync. */
  const pendingScrollRef = useRef(false);
  const [focusFlash, setFocusFlash] = useState(false);

  /** Keep URL in sync when param is missing or not allowed for this user. */
  useEffect(() => {
    if (modules.length === 0) return;
    if (moduleParam === activeModuleId) return;
    setModuleParam(activeModuleId);
  }, [modules.length, moduleParam, activeModuleId, setModuleParam]);

  const handleModuleChange = (next: string) => {
    if (next === activeModuleId) return;
    pendingScrollRef.current = true;
    setModuleParam(next);
  };

  /**
   * FR-1–FR-4: after a user-driven module change, focus + smooth-scroll the
   * detail section to the top of `<main>` (skeleton ok; do not wait for data).
   */
  useLayoutEffect(() => {
    if (!pendingScrollRef.current || !activeModuleId) return;

    const el = detailRef.current;
    if (!el) return;

    const cancelScroll = focusAndScrollAdminMainToElement(el);
    pendingScrollRef.current = false;

    setFocusFlash(false);
    const raf = requestAnimationFrame(() => setFocusFlash(true));
    return () => {
      cancelScroll();
      cancelAnimationFrame(raf);
      // Re-arm so React Strict Mode's effect re-run still scrolls.
      pendingScrollRef.current = true;
    };
  }, [activeModuleId]);

  useEffect(() => {
    if (!focusFlash) return;
    const timer = window.setTimeout(() => setFocusFlash(false), DETAIL_FOCUS_MS);
    return () => window.clearTimeout(timer);
  }, [focusFlash]);

  if (modules.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground shadow-sm">
        No modules are assigned to your account.
      </div>
    );
  }

  if (!activeModuleId) {
    return <HomeModuleTabFallback />;
  }

  const activeModule = modules.find((m) => m.moduleId === activeModuleId);
  const activeState = activeModule
    ? summaries[activeModule.moduleId]
    : undefined;

  return (
    <>
      <Tabs
        value={activeModuleId}
        onValueChange={handleModuleChange}
        className="w-full min-w-0 space-y-5"
      >
        <TabsList
          className={cn(
            "flex h-auto w-full grid grid-cols-6 items-stretch justify-start gap-3",
            "rounded-none border-0 bg-transparent p-0 shadow-none",
          )}
        >
          {modules.map((item) => {
            const state = summaries[item.moduleId];
            const active = item.moduleId === activeModuleId;
            return (
              <TabsTrigger
                key={item.moduleId}
                value={item.moduleId}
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
                  active={active}
                  isOptimistic={state?.isOptimistic}
                  isFetching={state?.isFetching}
                />
              </TabsTrigger>
            );
          })}
        </TabsList>

        {activeModule ? (
          <TabsContent
            value={activeModule.moduleId}
            className="mt-0 focus-visible:ring-0"
          >
            <div
              ref={detailRef}
              className={cn(
                "scroll-mt-4 outline-none",
                focusFlash && "home-detail-focus-flash",
              )}
            >
              <Suspense fallback={<HomeModuleTabFallback />}>
                <HomeModuleTabPanel
                  module={activeModule}
                  summary={activeState?.summary}
                />
              </Suspense>
            </div>
          </TabsContent>
        ) : null}
      </Tabs>
    </>
  );
}
