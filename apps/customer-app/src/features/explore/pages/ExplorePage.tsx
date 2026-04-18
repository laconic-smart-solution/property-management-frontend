import { ExploreHubNav } from "@customer-app/features/explore/components/ExploreHubNav";
import { ExploreUnitsPanel } from "@customer-app/features/explore/components/ExploreUnitsPanel";

/** Legacy shell; prefer routed `ExploreAllUnitsPage`. */
export function ExplorePage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-8 sm:px-6">
      <ExploreHubNav />
      <ExploreUnitsPanel />
    </div>
  );
}
