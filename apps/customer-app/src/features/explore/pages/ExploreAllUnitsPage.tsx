import { ExploreHubNav } from "@customer-app/features/explore/components/ExploreHubNav";
import { ExploreUnitsPanel } from "@customer-app/features/explore/components/ExploreUnitsPanel";

export function ExploreAllUnitsPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-8 sm:px-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Browse units
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Search every bookable space, narrow by location and type, then open a
          unit to reserve.
        </p>
      </div>
      <ExploreHubNav />
      <ExploreUnitsPanel />
    </div>
  );
}
