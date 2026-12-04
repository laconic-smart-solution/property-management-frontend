import { Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Input, cn } from "@repo/ui";
import { SpacePhotoPlaceholder } from "@customer-app/features/explore/components/SpacePhotoPlaceholder";
import { ExploreUnitImageFromStoredKey } from "@customer-app/features/explore/components/ExploreUnitImageFromStoredKey";
import { exploreListedHourlyThb } from "@customer-app/features/explore/lib/explore-price-rounding";
import type { ExploreSpace } from "@customer-app/features/explore/lib/explore-spaces";
import {
  useExploreUnitThumbnailMap,
  useExploreUnitsInfinite,
} from "@customer-app/shared/queries/customer-explore.query";

export function MultiBookingSpaceGrid({
  selectedUnitIds,
  onToggleSpace,
}: {
  selectedUnitIds: Set<number>;
  onToggleSpace: (space: ExploreSpace) => void;
}) {
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(q), 300);
    return () => window.clearTimeout(t);
  }, [q]);

  const browse = useExploreUnitsInfinite(
    {
      search: debounced,
      countryId: "all",
      cityId: "all",
      listingMode: "book",
    },
    undefined,
  );
  const spaces = useMemo(
    () => browse.data?.pages.flatMap((p) => p.spaces) ?? [],
    [browse.data],
  );
  const thumbs = useExploreUnitThumbnailMap(spaces.map((s) => s.id));

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (
          entries[0]?.isIntersecting &&
          browse.hasNextPage &&
          !browse.isFetchingNextPage
        ) {
          void browse.fetchNextPage();
        }
      },
      { rootMargin: "120px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [browse.hasNextPage, browse.isFetchingNextPage, browse.fetchNextPage]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <span className="text-[10px] font-semibold tracking-[0.2em] text-muted-foreground uppercase">
        Browse spaces
      </span>
      <div className="relative shrink-0">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name or code…"
          aria-label="Search spaces"
          className="h-10 rounded-xl border-border pl-9"
        />
      </div>
      <div
        className="min-h-0 flex-1 overflow-y-auto"
        role="list"
        aria-label="Space browse"
      >
        {browse.isPending && spaces.length === 0 ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(148px,1fr))] gap-2.5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card">
                <div className="aspect-square w-full animate-pulse bg-muted" />
                <div className="space-y-2 p-2.5">
                  <div className="h-3 w-4/5 animate-pulse bg-muted" />
                  <div className="h-3 w-1/2 animate-pulse bg-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : spaces.length === 0 ? (
          <p className="p-3 text-sm text-muted-foreground">No spaces found.</p>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(148px,1fr))] gap-2.5">
            {spaces.map((space) => {
              const idNum = Number(space.id);
              const selected = Number.isFinite(idNum) && selectedUnitIds.has(idNum);
              const hourly = exploreListedHourlyThb(space.pricePerMinute);
              const thumb = thumbs.data[space.id];
              const unavailable = space.availability === "unavailable";
              return (
                <button
                  key={space.id}
                  type="button"
                  role="listitem"
                  disabled={unavailable}
                  title={selected ? "Remove from booking" : "Add to booking"}
                  onClick={() => onToggleSpace(space)}
                  className={cn(
                    "group relative flex w-full flex-col overflow-hidden rounded-2xl border border-border bg-card text-left shadow-sm transition-[border-color,background,box-shadow]",
                    "hover:border-primary hover:bg-muted/80 hover:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--primary)_35%,transparent)]",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                    "disabled:cursor-not-allowed disabled:opacity-50",
                    selected &&
                      "border-primary shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--primary)_35%,transparent)]",
                  )}
                >
                  {thumb ? (
                    <ExploreUnitImageFromStoredKey
                      storedKey={thumb}
                      alt={space.name}
                      className="aspect-square w-full overflow-hidden border-b border-border"
                      imgClassName="size-full object-cover"
                    />
                  ) : (
                    <SpacePhotoPlaceholder
                      className="aspect-square w-full border-b border-border"
                      title={space.name}
                    />
                  )}
                  <div className="flex flex-1 flex-col gap-1.5 p-2.5 pb-3">
                    <div className="line-clamp-2 min-h-[2.7em] text-[12.5px] leading-snug font-medium">
                      {space.name}
                    </div>
                    <div className="flex flex-col gap-0.5 text-[11px] text-muted-foreground tabular-nums">
                      <span className="text-[12.5px] font-semibold text-foreground">
                        {hourly > 0 ? `฿${hourly.toLocaleString()} / hr` : "Rate n/a"}
                      </span>
                      <span className="truncate">
                        {space.floorLabel || space.buildingName}
                      </span>
                    </div>
                    {selected ? (
                      <span className="text-[10px] font-semibold tracking-wider text-primary uppercase">
                        Selected
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        )}
        <div ref={sentinelRef} className="h-4" />
        {browse.isFetchingNextPage ? (
          <p className="py-2 text-center text-[11px] text-muted-foreground">Loading more…</p>
        ) : null}
      </div>
    </div>
  );
}
