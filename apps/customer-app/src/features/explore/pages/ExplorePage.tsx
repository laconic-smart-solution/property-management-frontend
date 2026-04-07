import { Search } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@repo/ui";
import { MOCK_EXPLORE_UNITS } from "@customer-app/shared/mock";
import { SpacePhotoPlaceholder } from "@customer-app/features/explore/components/SpacePhotoPlaceholder";
import { cn } from "@customer-app/lib/cn";

const filters = ["All", "Hot Desk", "Meeting Room", "Private Office"] as const;

function availabilityDot(a: (typeof MOCK_EXPLORE_UNITS)[0]["availability"]) {
  switch (a) {
    case "available":
      return { label: "Available", dot: "bg-teal-500" };
    case "limited":
      return { label: "Limited", dot: "bg-orange-500" };
    default:
      return { label: "Unavailable", dot: "bg-red-500" };
  }
}

export function ExplorePage() {
  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          placeholder="Search spaces, buildings…"
          className="h-12 w-full rounded-2xl border border-border bg-card pl-10 pr-4 text-sm shadow-sm outline-none ring-primary/30 placeholder:text-muted-foreground focus:ring-2"
        />
      </div>
      <div className="-mx-1 flex gap-2 overflow-x-auto pb-1">
        {filters.map((f) => (
          <button
            key={f}
            type="button"
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium",
              f === "All"
                ? "border-primary bg-primary/15 text-primary"
                : "border-border bg-card text-muted-foreground",
            )}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
        {MOCK_EXPLORE_UNITS.map((u) => {
          const av = availabilityDot(u.availability);
          return (
            <article
              key={u.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
            >
              <SpacePhotoPlaceholder className="aspect-[3/2] w-full rounded-none rounded-t-2xl" />
              <div className="flex flex-1 flex-col p-3">
                <h3 className="font-semibold leading-tight text-foreground">{u.name}</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {u.projectName} · {u.floorLabel}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="rounded-md bg-secondary px-1.5 py-0.5 font-medium text-foreground">
                    {u.type}
                  </span>
                  <span>👥 {u.capacity}</span>
                  <span>📐 {u.areaSqm} sqm</span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs">
                    <span className={cn("size-2 rounded-full", av.dot)} />
                    {av.label}
                  </span>
                  {u.availability === "unavailable" ? (
                    <Button size="sm" variant="secondary" disabled>
                      Book
                    </Button>
                  ) : (
                    <Button asChild size="sm" variant="default">
                      <Link to={`/explore/${u.id}`}>Book</Link>
                    </Button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <p className="text-center text-xs text-muted-foreground">
        Map view — <span className="font-medium">coming soon</span>
      </p>
    </div>
  );
}
