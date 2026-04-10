import { Link } from "react-router-dom";
import { Button } from "@repo/ui";
import { usePrtyFloorCatalog } from "../hooks/use-prty-floor-catalog";

export function FloorListPage() {
  const { floors, loading, error, reload } = usePrtyFloorCatalog();

  if (loading && floors.length === 0) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-1/3 animate-pulse rounded-lg bg-muted" />
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-32 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
        <p className="text-sm text-destructive">{error}</p>
        <button
          type="button"
          className="text-sm font-medium text-primary underline"
          onClick={() => void reload()}
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-foreground">Select floor</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose a floor to browse bookable units.
        </p>
      </div>

      {floors.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
          No floor plans are available yet.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {floors.map((floor) => (
            <article
              key={floor.id}
              className="rounded-xl border border-border bg-card p-4 shadow-sm"
            >
              <p className="text-sm font-semibold text-foreground">{floor.floorTitle}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Project: {floor.projectName ?? "-"}
              </p>
              <p className="text-xs text-muted-foreground">
                Building: {floor.buildingName ?? "-"}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Units: {floor.availability.length}
              </p>
              <Button asChild size="sm" className="mt-3 w-full">
                <Link to={`/explore/floors/${floor.id}`}>Open floor</Link>
              </Button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
