import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import { SpacePhotoPlaceholder } from "@customer-app/features/explore/components/SpacePhotoPlaceholder";
import {
  loadExploreSpaces,
  type ExploreSpace,
} from "@customer-app/features/explore/lib/explore-spaces";
import { cn } from "@customer-app/lib/cn";

const filters = ["All", "Hot Desk", "Meeting Room", "Private Office"] as const;

function availabilityDot(a: ExploreSpace["availability"]) {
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
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] =
    useState<(typeof filters)[number]>("All");
  const [rows, setRows] = useState<ExploreSpace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void loadExploreSpaces()
      .then((data) => {
        if (cancelled) return;
        setRows(data);
        setError(null);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setError(extractApiErrorMessage(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    return rows.filter((u) => {
      if (
        activeFilter !== "All" &&
        !u.type.toLowerCase().includes(activeFilter.toLowerCase())
      ) {
        return false;
      }
      if (!query.trim()) return true;
      const haystack =
        `${u.name} ${u.projectName} ${u.buildingName} ${u.floorLabel} ${u.type}`.toLowerCase();
      return haystack.includes(query.toLowerCase());
    });
  }, [rows, query, activeFilter]);

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          placeholder="Search spaces, buildings…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-12 w-full rounded-2xl border border-border bg-card pl-10 pr-4 text-sm shadow-sm outline-none ring-primary/30 placeholder:text-muted-foreground focus:ring-2"
        />
      </div>
      <div className="-mx-1 flex gap-2 overflow-x-auto pb-1">
        {filters.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setActiveFilter(f)}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium",
              f === activeFilter
                ? "border-primary bg-primary/15 text-primary"
                : "border-border bg-card text-muted-foreground",
            )}
          >
            {f}
          </button>
        ))}
      </div>
      {loading ? (
        <p className="text-sm text-muted-foreground">Loading spaces…</p>
      ) : error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : null}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
        {filtered.map((u) => {
          const av = availabilityDot(u.availability);
          return (
            <article
              key={u.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
            >
              <SpacePhotoPlaceholder className="aspect-[3/2] w-full rounded-none rounded-t-2xl" />
              <div className="flex flex-1 flex-col p-3">
                <h3 className="font-semibold leading-tight text-foreground">
                  {u.name}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {u.projectName} · {u.buildingName} · {u.floorLabel}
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
    </div>
  );
}
