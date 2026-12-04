import { useSearchParams } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@repo/ui";
import { useCustomerLeaseContractsPage } from "@customer-app/shared/queries/customer-lease-contract.query";
import { useCustomerRentalContractsPage } from "@customer-app/shared/queries/customer-rental-contract.query";
import { useCustomerHoldingDepositsPage } from "@customer-app/shared/queries/customer-holding-deposit.query";
import { useMaintenanceTickets } from "@customer-app/features/maintenance/context/MaintenanceTicketsContext";
import { maintenanceIsOpen } from "@customer-app/features/maintenance/lib/maintenance-display";
import { ContractsPanel } from "../components/ContractsPanel";
import { HoldingDepositsPanel } from "../components/HoldingDepositsPanel";
import { MaintenancePanel } from "../components/MaintenancePanel";
import { parseSpacesHubTab, type SpacesHubTab } from "../lib/spaces-hub";

function CountBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-primary/10 px-1.5 text-[11px] font-semibold tabular-nums text-primary">
      {count}
    </span>
  );
}

/**
 * My Spaces hub: contracts, holding deposits and maintenance in one place.
 * The active tab is stored in `?tab=` so every section is deep-linkable.
 */
export function MySpacesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = parseSpacesHubTab(searchParams.get("tab"));

  const rentalQ = useCustomerRentalContractsPage(1, 50);
  const leaseQ = useCustomerLeaseContractsPage(1, 50);
  const holdsQ = useCustomerHoldingDepositsPage({
    pageNumber: 1,
    pageSize: 20,
    filter: { status: "ACTIVE" },
  });
  const { tickets } = useMaintenanceTickets();

  const contractCount = (rentalQ.data?.data?.length ?? 0) + (leaseQ.data?.data?.length ?? 0);
  const activeHolds = holdsQ.data?.data?.length ?? 0;
  const openTickets = tickets.filter((t) => maintenanceIsOpen(t.status)).length;

  const setTab = (next: SpacesHubTab) => {
    setSearchParams(next === "contracts" ? {} : { tab: next }, { replace: true });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          My Spaces
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          Your contracts, holding deposits and maintenance requests — everything about the
          spaces you use, in one place.
        </p>
      </header>

      <Tabs
        value={tab}
        onValueChange={(v) => setTab(parseSpacesHubTab(v))}
        className="space-y-5"
      >
        <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-full border border-border bg-card p-1 sm:w-fit">
          <TabsTrigger value="contracts" className="rounded-full px-4 py-1.5">
            Contracts
            <CountBadge count={contractCount} />
          </TabsTrigger>
          <TabsTrigger value="holds" className="rounded-full px-4 py-1.5">
            Holding deposits
            <CountBadge count={activeHolds} />
          </TabsTrigger>
          <TabsTrigger value="maintenance" className="rounded-full px-4 py-1.5">
            Maintenance
            <CountBadge count={openTickets} />
          </TabsTrigger>
        </TabsList>

        <TabsContent value="contracts" className="mt-0">
          <ContractsPanel />
        </TabsContent>
        <TabsContent value="holds" className="mt-0">
          <HoldingDepositsPanel />
        </TabsContent>
        <TabsContent value="maintenance" className="mt-0">
          <MaintenancePanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
