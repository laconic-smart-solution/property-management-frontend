import { lazy, Suspense, useMemo } from "react";
import { Inbox, LayoutGrid } from "lucide-react";
import { Tabs, TabsContent, cn } from "@repo/ui";
import { useUrlQueryParam } from "@repo/hooks";
import { PageHeader } from "@/components/shell/PageHeader";
import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import { ModulePageShell } from "@/features/home/ModulePageShell";
import {
  HomeFeatureCardTabsList,
  HomeFeatureCardTabsTrigger,
} from "@/features/home/HomeStagger";
import { HomeModuleTabFallback } from "@/features/home/HomeModuleTabFallback";

const MaintenanceInboxPage = lazy(async () => {
  const m = await import("@maintenance-service/pages/MaintenanceInboxPage");
  return { default: m.MaintenanceInboxPage };
});

const MaintenanceUnitsPage = lazy(async () => {
  const m = await import("@maintenance-service/pages/MaintenanceUnitsPage");
  return { default: m.MaintenanceUnitsPage };
});

const MAINTENANCE_FEATURE_PARAM = "maintenanceFeature";

const MAINTENANCE_FEATURES = [
  {
    id: "inbox",
    label: "Ticket inbox",
    description: "Review, assign, and resolve maintenance tickets",
    icon: Inbox,
  },
  {
    id: "units",
    label: "Units",
    description: "Browse units and open maintenance requests",
    icon: LayoutGrid,
  },
] as const;

type MaintenanceFeatureId = (typeof MAINTENANCE_FEATURES)[number]["id"];

function isMaintenanceFeatureId(value: string): value is MaintenanceFeatureId {
  return MAINTENANCE_FEATURES.some((f) => f.id === value);
}

export function HomeMaintenancePanel({
  summary,
}: {
  summary?: HomeModuleSummary;
}) {
  const [featureParam, setFeatureParam] = useUrlQueryParam(
    MAINTENANCE_FEATURE_PARAM,
    "inbox",
    {
      replace: true,
      resetParamsOnChange: [],
      preventScrollReset: true,
    },
  );

  const activeFeature: MaintenanceFeatureId = isMaintenanceFeatureId(featureParam)
    ? featureParam
    : "inbox";

  const activeMeta = useMemo(
    () =>
      MAINTENANCE_FEATURES.find((f) => f.id === activeFeature) ??
      MAINTENANCE_FEATURES[0],
    [activeFeature],
  );

  return (
    <ModulePageShell summary={summary}>
      <PageHeader
        breadcrumbs={[{ label: "Maintenance & Service" }]}
        title="Maintenance & Service"
        description="Review incoming maintenance tickets, assign technicians, track progress, and inspect unit service history."
      />
      <Tabs
        value={activeFeature}
        onValueChange={setFeatureParam}
        className="w-full min-w-0 space-y-4"
      >
        <HomeFeatureCardTabsList
          className={cn(
            "grid h-auto w-full grid-cols-1 gap-2 sm:grid-cols-2",
            "rounded-none border-0 bg-transparent p-0 shadow-none",
          )}
        >
          {MAINTENANCE_FEATURES.map((feature, index) => {
            const active = feature.id === activeFeature;
            return (
              <HomeFeatureCardTabsTrigger
                key={feature.id}
                index={index}
                value={feature.id}
                className={cn(
                  "h-auto w-full items-start justify-start gap-2 rounded-xl border p-3 text-left shadow-none",
                  "bg-background text-foreground",
                  "data-[state=active]:bg-primary/5 data-[state=active]:text-foreground data-[state=active]:shadow-none",
                  active
                    ? "border-primary ring-1 ring-primary/30"
                    : "border-border hover:border-primary/40",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg",
                    active
                      ? "bg-primary/15 text-primary"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  <feature.icon className="size-4" aria-hidden />
                </span>
                <span className="min-w-0 space-y-0.5">
                  <span className="block text-sm font-semibold leading-tight">
                    {feature.label}
                  </span>
                  <span className="block text-xs font-normal text-muted-foreground">
                    {feature.description}
                  </span>
                </span>
              </HomeFeatureCardTabsTrigger>
            );
          })}
        </HomeFeatureCardTabsList>

        <div className="rounded-lg border border-border/80 bg-muted/20 p-3 sm:p-4">
          <p className="mb-3 text-sm font-medium text-foreground">
            {activeMeta.label}
          </p>
          <TabsContent value="inbox" className="mt-0 focus-visible:ring-0">
            <Suspense fallback={<HomeModuleTabFallback />}>
              <MaintenanceInboxPage />
            </Suspense>
          </TabsContent>
          <TabsContent value="units" className="mt-0 focus-visible:ring-0">
            <Suspense fallback={<HomeModuleTabFallback />}>
              <MaintenanceUnitsPage />
            </Suspense>
          </TabsContent>
        </div>
      </Tabs>
    </ModulePageShell>
  );
}
