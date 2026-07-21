import { lazy, Suspense } from "react";
import { ModuleId, type ModuleNavItem } from "@/modules";
import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import { formatHomeMetricValue } from "@/features/home/home-module-summary.map";
import { HomeModuleTabFallback } from "@/features/home/HomeModuleTabFallback";
import { HomePrtyQueryScope } from "@/features/home/HomePrtyQueryScope";
import { HomeTnntQueryScope } from "@/features/home/HomeTnntQueryScope";

const HomeOrganizationsPanel = lazy(async () => {
  const m = await import("@/features/home/HomeOrganizationsPanel");
  return { default: m.HomeOrganizationsPanel };
});

const HomePropertyManagementPanel = lazy(async () => {
  const m = await import("@/features/home/HomePropertyManagementPanel");
  return { default: m.HomePropertyManagementPanel };
});

const HomeUsersPanel = lazy(async () => {
  const m = await import("@/features/home/HomeUsersPanel");
  return { default: m.HomeUsersPanel };
});

const HomeBookingsPanel = lazy(async () => {
  const m = await import("@/features/home/HomeBookingsPanel");
  return { default: m.HomeBookingsPanel };
});

/**
 * Active module panel — Organizations, Property Management, Users, and Bookings
 * are bound; others stay placeholder.
 */
export function HomeModuleTabPanel({
  module,
  summary,
}: {
  module: ModuleNavItem;
  summary?: HomeModuleSummary;
}) {
  if (module.moduleId === ModuleId.Organizations) {
    return (
      <Suspense fallback={<HomeModuleTabFallback />}>
        <HomeOrganizationsPanel />
      </Suspense>
    );
  }

  if (module.moduleId === ModuleId.PropertyManagement) {
    return (
      <Suspense fallback={<HomeModuleTabFallback />}>
        <HomePrtyQueryScope>
          <HomePropertyManagementPanel summary={summary} />
        </HomePrtyQueryScope>
      </Suspense>
    );
  }

  if (module.moduleId === ModuleId.Tenants) {
    return (
      <Suspense fallback={<HomeModuleTabFallback />}>
        <HomeTnntQueryScope>
          <HomeUsersPanel summary={summary} />
        </HomeTnntQueryScope>
      </Suspense>
    );
  }

  if (module.moduleId === ModuleId.Bookings) {
    return (
      <Suspense fallback={<HomeModuleTabFallback />}>
        <HomeBookingsPanel summary={summary} />
      </Suspense>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <module.icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-foreground">{module.label}</h2>
          <p className="text-sm text-muted-foreground">
            Tracker content for this module will appear here.
          </p>
        </div>
      </div>

      {summary && summary.metrics.length > 0 ? (
        <dl className="mt-5 grid gap-3 sm:grid-cols-3">
          {summary.metrics.map((metric) => (
            <div
              key={metric.key}
              className="rounded-lg border border-border/80 bg-muted/30 px-3 py-2.5"
            >
              <dt className="text-xs font-medium text-muted-foreground">
                {metric.label}
              </dt>
              <dd className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                {formatHomeMetricValue(metric)}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </div>
  );
}
