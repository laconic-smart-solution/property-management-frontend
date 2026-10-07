import { useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger, cn } from "@repo/ui";
import { useUrlQueryParam } from "@repo/hooks";
import { HomeModuleTabs } from "@/features/home/HomeModuleTabs";

/** URL query key for the home shell tab (`/home?tab=features`). */
const HOME_SHELL_TAB_PARAM = "tab";

const HOME_SHELL_TAB_FEATURES = "features";

const HOME_SHELL_TABS = [HOME_SHELL_TAB_FEATURES] as const;
type HomeShellTab = (typeof HOME_SHELL_TABS)[number];

function isHomeShellTab(value: string): value is HomeShellTab {
  return (HOME_SHELL_TABS as readonly string[]).includes(value);
}

/**
 * Top-level home tabs. Module summary cards live under Features;
 * other shell tabs can be added here without removing HomeModuleTabs.
 */
export function HomeShellTabs() {
  const [tabParam, setTabParam] = useUrlQueryParam(
    HOME_SHELL_TAB_PARAM,
    HOME_SHELL_TAB_FEATURES,
    {
      replace: true,
      resetParamsOnChange: [],
      preventScrollReset: true,
    },
  );

  const activeTab: HomeShellTab = isHomeShellTab(tabParam)
    ? tabParam
    : HOME_SHELL_TAB_FEATURES;

  useEffect(() => {
    if (tabParam === activeTab) return;
    setTabParam(activeTab);
  }, [tabParam, activeTab, setTabParam]);

  return (
    <Tabs
      value={activeTab}
      onValueChange={setTabParam}
      className="w-full min-w-0 space-y-5"
    >
      <TabsList
        className={cn(
          "h-auto w-full justify-start gap-1 rounded-none border-b border-border bg-transparent p-0",
        )}
      >
        <TabsTrigger
          value={HOME_SHELL_TAB_FEATURES}
          className={cn(
            "rounded-none border-b-2 border-transparent bg-transparent px-3 py-2.5 text-sm font-medium text-muted-foreground shadow-none",
            "hover:text-foreground",
            "data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none",
          )}
        >
          Features
        </TabsTrigger>
      </TabsList>

      <TabsContent
        value={HOME_SHELL_TAB_FEATURES}
        className="mt-0 focus-visible:ring-0"
      >
        <HomeModuleTabs />
      </TabsContent>
    </Tabs>
  );
}
