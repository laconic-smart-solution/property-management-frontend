import { lazy, Suspense, useMemo } from "react";
import { Megaphone, MessageSquare } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger, cn } from "@repo/ui";
import { useUrlQueryParam } from "@repo/hooks";
import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import { formatHomeMetricValue } from "@/features/home/home-module-summary.map";
import { HomeModuleTabFallback } from "@/features/home/HomeModuleTabFallback";

const AnnouncementListPage = lazy(async () => {
  const m = await import(
    "@communication-notification/pages/AnnouncementListPage"
  );
  return { default: m.AnnouncementListPage };
});

const ChatInboxPage = lazy(async () => {
  const m = await import("@communication-notification/pages/ChatInboxPage");
  return { default: m.ChatInboxPage };
});

const COMMUNICATIONS_FEATURE_PARAM = "communicationsFeature";

const COMMUNICATIONS_FEATURES = [
  {
    id: "announcements",
    label: "Announcements",
    description: "Broadcast messages to tenants and audiences",
    icon: Megaphone,
  },
  {
    id: "chats",
    label: "Chats",
    description: "Support conversations with tenants",
    icon: MessageSquare,
  },
] as const;

type CommunicationsFeatureId = (typeof COMMUNICATIONS_FEATURES)[number]["id"];

function isCommunicationsFeatureId(
  value: string,
): value is CommunicationsFeatureId {
  return COMMUNICATIONS_FEATURES.some((f) => f.id === value);
}

export function HomeCommunicationsPanel({
  summary,
}: {
  summary?: HomeModuleSummary;
}) {
  const [featureParam, setFeatureParam] = useUrlQueryParam(
    COMMUNICATIONS_FEATURE_PARAM,
    "announcements",
    {
      replace: true,
      resetParamsOnChange: [],
      preventScrollReset: true,
    },
  );

  const activeFeature: CommunicationsFeatureId = isCommunicationsFeatureId(
    featureParam,
  )
    ? featureParam
    : "announcements";

  const activeMeta = useMemo(
    () =>
      COMMUNICATIONS_FEATURES.find((f) => f.id === activeFeature) ??
      COMMUNICATIONS_FEATURES[0],
    [activeFeature],
  );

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
            "grid h-auto w-full grid-cols-1 gap-2 sm:grid-cols-2",
            "rounded-none border-0 bg-transparent p-0 shadow-none",
          )}
        >
          {COMMUNICATIONS_FEATURES.map((feature) => {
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
          <TabsContent value="announcements" className="mt-0 focus-visible:ring-0">
            <Suspense fallback={<HomeModuleTabFallback />}>
              <AnnouncementListPage />
            </Suspense>
          </TabsContent>
          <TabsContent value="chats" className="mt-0 focus-visible:ring-0">
            <Suspense fallback={<HomeModuleTabFallback />}>
              <ChatInboxPage />
            </Suspense>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
