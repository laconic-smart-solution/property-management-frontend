import { lazy, Suspense, useMemo } from "react";
import { CalendarCheck, CalendarOff, CalendarRange, DoorOpen, Users } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger, cn } from "@repo/ui";
import { useUrlQueryParam } from "@repo/hooks";
import { PageHeader } from "@/components/shell/PageHeader";
import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import { formatHomeMetricValue } from "@/features/home/home-module-summary.map";
import { HomeModuleTabFallback } from "@/features/home/HomeModuleTabFallback";

const ReservationListPage = lazy(async () => {
  const m = await import("@booking-reservation/pages/ReservationListPage");
  return { default: m.ReservationListPage };
});

const RateManagementPage = lazy(async () => {
  const m = await import("@booking-reservation/pages/RateManagementPage");
  return { default: m.RateManagementPage };
});

const BlackoutManagementPage = lazy(async () => {
  const m = await import("@booking-reservation/pages/BlackoutManagementPage");
  return { default: m.BlackoutManagementPage };
});

const FacilityReservationsPage = lazy(async () => {
  const m = await import("@booking-reservation/pages/FacilityReservationsPage");
  return { default: m.FacilityReservationsPage };
});

const CustomerBookingsPage = lazy(async () => {
  const m = await import("@booking-reservation/pages/CustomerBookingsPage");
  return { default: m.CustomerBookingsPage };
});

const BOOKING_FEATURE_PARAM = "bookingFeature";

const BOOKING_FEATURES = [
  {
    id: "reservations",
    label: "Reservations",
    description: "Unit reservation list, calendar, check-in/out",
    icon: CalendarCheck,
  },
  {
    id: "rates",
    label: "Rates",
    description: "Daily, weekly, and monthly rate configuration",
    icon: CalendarRange,
  },
  {
    id: "blackouts",
    label: "Blackout dates",
    description: "Block units for maintenance or closures",
    icon: CalendarOff,
  },
  {
    id: "facilities",
    label: "Facility bookings",
    description: "Shared facility reservation management",
    icon: DoorOpen,
  },
  {
    id: "customer-bookings",
    label: "Customer bookings",
    description: "Approve, reject, and manage customer requests",
    icon: Users,
  },
] as const;

type BookingFeatureId = (typeof BOOKING_FEATURES)[number]["id"];

function isBookingFeatureId(value: string): value is BookingFeatureId {
  return BOOKING_FEATURES.some((f) => f.id === value);
}

/**
 * Home → Booking & Reservation: summary metrics + Features tab with module screens.
 */
export function HomeBookingsPanel({
  summary,
}: {
  summary?: HomeModuleSummary;
}) {
  const [featureParam, setFeatureParam] = useUrlQueryParam(
    BOOKING_FEATURE_PARAM,
    "reservations",
    {
      replace: true,
      resetParamsOnChange: [],
      preventScrollReset: true,
    },
  );

  const activeFeature: BookingFeatureId = isBookingFeatureId(featureParam)
    ? featureParam
    : "reservations";

  const activeMeta = useMemo(
    () => BOOKING_FEATURES.find((f) => f.id === activeFeature) ?? BOOKING_FEATURES[0],
    [activeFeature],
  );

  return (
    <div className="space-y-5 rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <PageHeader
        breadcrumbs={[
          { label: "Home", to: "/home" },
          { label: "Booking & Reservation" },
        ]}
        title="Booking & Reservation"
        description="Live summary and booking module features."
      />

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

      <Tabs defaultValue="features" className="w-full min-w-0 space-y-4">
        <TabsList
          className={cn(
            "h-auto w-full justify-start gap-1 rounded-none border-b border-border bg-transparent p-0",
          )}
        >
          <TabsTrigger
            value="features"
            className={cn(
              "rounded-none border-b-2 border-transparent bg-transparent px-3 py-2.5 text-sm font-medium text-muted-foreground shadow-none",
              "hover:text-foreground",
              "data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none",
            )}
          >
            Features
          </TabsTrigger>
        </TabsList>

        <TabsContent value="features" className="mt-0 space-y-4 focus-visible:ring-0">
          <Tabs
            value={activeFeature}
            onValueChange={setFeatureParam}
            className="w-full min-w-0 space-y-4"
          >
            <TabsList
              className={cn(
                "grid h-auto w-full grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4",
                "rounded-none border-0 bg-transparent p-0 shadow-none",
              )}
            >
              {BOOKING_FEATURES.map((feature) => {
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
              <TabsContent value="reservations" className="mt-0 focus-visible:ring-0">
                <Suspense fallback={<HomeModuleTabFallback />}>
                  <ReservationListPage />
                </Suspense>
              </TabsContent>
              <TabsContent value="rates" className="mt-0 focus-visible:ring-0">
                <Suspense fallback={<HomeModuleTabFallback />}>
                  <RateManagementPage />
                </Suspense>
              </TabsContent>
              <TabsContent value="blackouts" className="mt-0 focus-visible:ring-0">
                <Suspense fallback={<HomeModuleTabFallback />}>
                  <BlackoutManagementPage />
                </Suspense>
              </TabsContent>
              <TabsContent value="facilities" className="mt-0 focus-visible:ring-0">
                <Suspense fallback={<HomeModuleTabFallback />}>
                  <FacilityReservationsPage />
                </Suspense>
              </TabsContent>
              <TabsContent
                value="customer-bookings"
                className="mt-0 focus-visible:ring-0"
              >
                <Suspense fallback={<HomeModuleTabFallback />}>
                  <CustomerBookingsPage />
                </Suspense>
              </TabsContent>
            </div>
          </Tabs>
        </TabsContent>
      </Tabs>
    </div>
  );
}
