import { ExploreHubNav } from "@customer-app/features/explore/components/ExploreHubNav";
import { ExploreUnitsPanel } from "@customer-app/features/explore/components/ExploreUnitsPanel";

export function ExploreAllUnitsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
      <header className="flex flex-col gap-5 border-b border-border/70 pb-8 pt-1 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
        <div className="min-w-0 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
            Explore
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Browse units
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
            Switch between hourly booking and lease-style rentals, narrow by location and
            type, then open a space for full details.
          </p>
        </div>
        <div className="shrink-0 sm:pb-0.5">
          <ExploreHubNav className="sm:justify-end" />
        </div>
      </header>

      <div className="mt-8">
        <ExploreUnitsPanel />
      </div>
    </div>
  );
}
