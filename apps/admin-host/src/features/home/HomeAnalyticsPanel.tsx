import { lazy, Suspense, useMemo } from "react";
import {
  BarChart3,
  BedDouble,
  CalendarCheck,
  FileBarChart,
  Receipt,
  Wallet,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger, cn } from "@repo/ui";
import { useUrlQueryParam } from "@repo/hooks";
import { AnalyticsFiltersScope } from "@analytics-reporting/components/AnalyticsFiltersScope";
import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import { formatHomeMetricValue } from "@/features/home/home-module-summary.map";
import { HomeModuleTabFallback } from "@/features/home/HomeModuleTabFallback";

const OverviewPage = lazy(async () => {
  const m = await import("@analytics-reporting/pages/OverviewPage");
  return { default: m.OverviewPage };
});

const RevenueAnalyticsPage = lazy(async () => {
  const m = await import("@analytics-reporting/pages/RevenueAnalyticsPage");
  return { default: m.RevenueAnalyticsPage };
});

const BookingAnalyticsPage = lazy(async () => {
  const m = await import("@analytics-reporting/pages/BookingAnalyticsPage");
  return { default: m.BookingAnalyticsPage };
});

const BillingAnalyticsPage = lazy(async () => {
  const m = await import("@analytics-reporting/pages/BillingAnalyticsPage");
  return { default: m.BillingAnalyticsPage };
});

const RoomAvailabilityPage = lazy(async () => {
  const m = await import("@analytics-reporting/pages/RoomAvailabilityPage");
  return { default: m.RoomAvailabilityPage };
});

const ReportsPage = lazy(async () => {
  const m = await import("@analytics-reporting/pages/ReportsPage");
  return { default: m.ReportsPage };
});

const ANALYTICS_FEATURE_PARAM = "analyticsFeature";

const ANALYTICS_FEATURES = [
  {
    id: "overview",
    label: "Overview",
    description: "Cross-module KPIs and operational snapshot",
    icon: BarChart3,
  },
  {
    id: "revenue",
    label: "Revenue",
    description: "Revenue trends and breakdowns",
    icon: Wallet,
  },
  {
    id: "bookings",
    label: "Bookings",
    description: "Reservation volume and conversion",
    icon: CalendarCheck,
  },
  {
    id: "billing",
    label: "Billing & Payment",
    description: "Invoices, receipts, and collections",
    icon: Receipt,
  },
  {
    id: "room-availability",
    label: "Room Availability",
    description: "Live occupancy and floor-plan view",
    icon: BedDouble,
  },
  {
    id: "reports",
    label: "Reports",
    description: "Exportable analytics reports",
    icon: FileBarChart,
  },
] as const;

type AnalyticsFeatureId = (typeof ANALYTICS_FEATURES)[number]["id"];

function isAnalyticsFeatureId(value: string): value is AnalyticsFeatureId {
  return ANALYTICS_FEATURES.some((f) => f.id === value);
}

export function HomeAnalyticsPanel({
  summary,
}: {
  summary?: HomeModuleSummary;
}) {
  const [featureParam, setFeatureParam] = useUrlQueryParam(
    ANALYTICS_FEATURE_PARAM,
    "overview",
    {
      replace: true,
      resetParamsOnChange: [],
      preventScrollReset: true,
    },
  );

  const activeFeature: AnalyticsFeatureId = isAnalyticsFeatureId(featureParam)
    ? featureParam
    : "overview";

  const activeMeta = useMemo(
    () =>
      ANALYTICS_FEATURES.find((f) => f.id === activeFeature) ??
      ANALYTICS_FEATURES[0],
    [activeFeature],
  );

  const showDateRangeBar = activeFeature !== "room-availability";

  return (
    <div className="space-y-5 rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
      {summary && summary.metrics.length > 0 ? (
        <dl className="grid gap-3 sm:grid-cols-3">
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

      <Tabs
        value={activeFeature}
        onValueChange={setFeatureParam}
        className="w-full min-w-0 space-y-4"
      >
        <TabsList
          className={cn(
            "grid h-auto w-full grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3",
            "rounded-none border-0 bg-transparent p-0 shadow-none",
          )}
        >
          {ANALYTICS_FEATURES.map((feature) => {
            const active = feature.id === activeFeature;
            return (
              <TabsTrigger
                key={feature.id}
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
              </TabsTrigger>
            );
          })}
        </TabsList>

        <div className="rounded-lg border border-border/80 bg-muted/20 p-3 sm:p-4">
          <p className="mb-3 text-sm font-medium text-foreground">
            {activeMeta.label}
          </p>
          <AnalyticsFiltersScope showDateRangeBar={showDateRangeBar}>
            <TabsContent value="overview" className="mt-0 focus-visible:ring-0">
              <Suspense fallback={<HomeModuleTabFallback />}>
                <OverviewPage />
              </Suspense>
            </TabsContent>
            <TabsContent value="revenue" className="mt-0 focus-visible:ring-0">
              <Suspense fallback={<HomeModuleTabFallback />}>
                <RevenueAnalyticsPage />
              </Suspense>
            </TabsContent>
            <TabsContent value="bookings" className="mt-0 focus-visible:ring-0">
              <Suspense fallback={<HomeModuleTabFallback />}>
                <BookingAnalyticsPage />
              </Suspense>
            </TabsContent>
            <TabsContent value="billing" className="mt-0 focus-visible:ring-0">
              <Suspense fallback={<HomeModuleTabFallback />}>
                <BillingAnalyticsPage />
              </Suspense>
            </TabsContent>
            <TabsContent
              value="room-availability"
              className="mt-0 focus-visible:ring-0"
            >
              <Suspense fallback={<HomeModuleTabFallback />}>
                <RoomAvailabilityPage />
              </Suspense>
            </TabsContent>
            <TabsContent value="reports" className="mt-0 focus-visible:ring-0">
              <Suspense fallback={<HomeModuleTabFallback />}>
                <ReportsPage />
              </Suspense>
            </TabsContent>
          </AnalyticsFiltersScope>
        </div>
      </Tabs>
    </div>
  );
}
