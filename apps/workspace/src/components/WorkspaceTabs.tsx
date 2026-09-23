import { useMemo } from "react";
import { NavLink } from "react-router-dom";
import { Activity, Building2, type LucideIcon, Users } from "lucide-react";
import { cn, Skeleton } from "@repo/ui";
import { defaultWorkspaceFilters } from "@workspace/shared/lib/workspace-filters";
import { useWorkspaceCards } from "@workspace/shared/queries/workspace.query";
import { useInventoryCards } from "@workspace/shared/queries/workspace-inventory.query";
import { usePeopleCards } from "@workspace/shared/queries/workspace-people.query";
import type { WorkspaceCard } from "@workspace/shared/types/workspace-api.types";

type TabMetric = { label: string; value: string };

type WorkspaceTabDef = {
  to: string;
  end: boolean;
  label: string;
  description: string;
  icon: LucideIcon;
  metricCodes: string[];
};

/** Slide width for the upcoming carousel — cards must not stretch with the row. */
export const WORKSPACE_TAB_CARD_WIDTH_CLASS = "w-80";

const WORKSPACE_TABS: WorkspaceTabDef[] = [
  {
    to: "/workspace",
    end: true,
    label: "Operations",
    description: "Bookings, contracts, billing",
    icon: Activity,
    metricCodes: [
      "dashboard.booking_new_in_period",
      "dashboard.contract_signed_in_period",
      "dashboard.invoice_issued_in_period",
    ],
  },
  {
    to: "/workspace/inventory",
    end: false,
    label: "Inventory",
    description: "Projects, units, occupancy",
    icon: Building2,
    metricCodes: [
      "dashboard.unit_total",
      "dashboard.unit_occupied",
      "dashboard.unit_vacant",
    ],
  },
  {
    to: "/workspace/people",
    end: false,
    label: "People",
    description: "Customers, tenants, staff",
    icon: Users,
    metricCodes: [
      "dashboard.customer_total",
      "dashboard.tenant_total",
      "dashboard.staff_total",
    ],
  },
];

function metricsFromCards(cards: WorkspaceCard[] | undefined, codes: string[]): TabMetric[] {
  if (!cards?.length) return [];
  return codes.flatMap((code) => {
    const card = cards.find((entry) => entry.permission.code === code);
    if (!card) return [];
    const value =
      card.format === "currency" ? `฿${card.count.toLocaleString()}` : card.count.toLocaleString();
    return [{ label: card.permission.name, value }];
  });
}

function WorkspaceTabCard({
  tab,
  cards,
  isLoading,
}: {
  tab: WorkspaceTabDef;
  cards: WorkspaceCard[] | undefined;
  isLoading: boolean;
}) {
  const metrics = metricsFromCards(cards, tab.metricCodes);
  const Icon = tab.icon;

  return (
    <NavLink
      to={tab.to}
      end={tab.end}
      className={({ isActive }) =>
        cn(
          "group flex h-full w-full flex-col gap-3 rounded-xl border bg-card p-4 text-left shadow-sm transition-all duration-150",
          isActive
            ? "border-primary bg-primary/5 ring-2 ring-primary/30"
            : "border-border hover:border-primary/50 hover:bg-primary/5 hover:shadow-md",
        )
      }
    >
      {({ isActive }) => (
        <>
          <div className="flex min-w-0 items-start gap-2.5">
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground",
              )}
            >
              <Icon className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="truncate text-sm font-semibold leading-snug text-foreground">
                {tab.label}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {isLoading ? "Refreshing…" : tab.description}
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-3 gap-2 border-t border-border/80 pt-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="min-w-0 space-y-1.5">
                  <Skeleton className="h-3 w-14" />
                  <Skeleton className="h-4 w-10" />
                </div>
              ))}
            </div>
          ) : metrics.length > 0 ? (
            <dl className="grid grid-cols-3 gap-2 border-t border-border/80 pt-3">
              {metrics.map((metric) => (
                <div key={metric.label} className="min-w-0">
                  <dt className="truncate text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                    {metric.label}
                  </dt>
                  <dd className="mt-0.5 truncate text-sm font-semibold tabular-nums text-foreground">
                    {metric.value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="border-t border-border/80 pt-3 text-xs text-muted-foreground">
              Metrics unavailable
            </p>
          )}
        </>
      )}
    </NavLink>
  );
}

export function WorkspaceTabs() {
  const filters = useMemo(() => defaultWorkspaceFilters(), []);
  const operationsQuery = useWorkspaceCards(filters);
  const inventoryQuery = useInventoryCards(filters.range);
  const peopleQuery = usePeopleCards(filters.range);

  const cardsByTab = {
    "/workspace": operationsQuery.data,
    "/dashboard/inventory": inventoryQuery.data,
    "/dashboard/people": peopleQuery.data,
  };
  const loadingByTab = {
    "/workspace": operationsQuery.isLoading,
    "/dashboard/inventory": inventoryQuery.isLoading,
    "/dashboard/people": peopleQuery.isLoading,
  };

  return (
    <nav
      aria-label="Workspace sections"
      className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 [scrollbar-width:thin]"
    >
      {WORKSPACE_TABS.map((tab) => (
        <div key={tab.to} className={cn("shrink-0 snap-start", WORKSPACE_TAB_CARD_WIDTH_CLASS)}>
          <WorkspaceTabCard
            tab={tab}
            cards={cardsByTab[tab.to as keyof typeof cardsByTab]}
            isLoading={loadingByTab[tab.to as keyof typeof loadingByTab]}
          />
        </div>
      ))}
    </nav>
  );
}
