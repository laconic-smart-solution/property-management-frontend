import { lazy, Suspense, useMemo } from "react";
import { Megaphone, MessageSquare } from "lucide-react";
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
    <ModulePageShell summary={summary}>
      <PageHeader
        breadcrumbs={[{ label: "Communication & Notification" }]}
        title="Communication & Notification"
        description="Broadcast announcements to tenants and manage real-time support chat conversations."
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
          {COMMUNICATIONS_FEATURES.map((feature, index) => {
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
    </ModulePageShell>
  );
}
