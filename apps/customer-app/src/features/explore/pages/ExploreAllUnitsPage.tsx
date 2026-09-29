import { ExploreUnitsPanel } from "@customer-app/features/explore/components/ExploreUnitsPanel";

/** Browse spaces — grid-first listing at `/:org/explore/units`. */
export function ExploreAllUnitsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
      <ExploreUnitsPanel browseChrome />
    </div>
  );
}
