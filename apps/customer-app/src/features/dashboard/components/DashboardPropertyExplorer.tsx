import { useMemo, useState } from "react";
import { ArrowRight, ChevronRight, MapPin, Ruler, Sparkles, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@repo/ui";
import { ExploreUnitImageFromStoredKey } from "@customer-app/features/explore/components/ExploreUnitImageFromStoredKey";
import { SpacePhotoPlaceholder } from "@customer-app/features/explore/components/SpacePhotoPlaceholder";
import {
  exploreSpaceListPrice,
} from "@customer-app/features/explore/lib/explore-space-price";
import {
  exploreSpaceMatchesListingMode,
  type CustomerExploreListingMode,
} from "@customer-app/features/explore/lib/customer-explore-unit-filter";
import type { ExploreSpace } from "@customer-app/features/explore/lib/explore-spaces";
import {
  parseHexColor,
} from "@customer-app/features/explore/lib/explore-pill-colors";
import { cn } from "@customer-app/lib/cn";
import {
  useExploreSpaces,
  useExploreUnitThumbnailMap,
} from "@customer-app/shared/queries/customer-explore.query";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";

const PREVIEW_LIMIT = 5;

function locationLine(space: ExploreSpace): string {
  return [space.projectName, space.buildingName, space.floorLabel].filter(Boolean).join(" · ");
}

function sortForExplorer(list: ExploreSpace[]): ExploreSpace[] {
  return [...list].sort((a, b) => {
    const ao = a.availability === "available" ? 0 : a.availability === "limited" ? 1 : 2;
    const bo = b.availability === "available" ? 0 : b.availability === "limited" ? 1 : 2;
    if (ao !== bo) return ao - bo;
    return b.areaSqm - a.areaSqm;
  });
}

function PriceHint({
  space,
  mode,
}: {
  space: ExploreSpace;
  mode: CustomerExploreListingMode;
}) {
  const p = exploreSpaceListPrice(space, mode);
  if (mode === "rent") {
    return p != null ? (
      <p className="text-sm font-semibold text-foreground">
        ฿{p.toLocaleString()}
        <span className="text-[10px] font-normal text-muted-foreground"> /month</span>
      </p>
    ) : (
      <p className="text-xs text-muted-foreground">Lease · see details</p>
    );
  }
  return p != null ? (
    <p className="text-sm font-semibold text-foreground">
      ฿{p.toLocaleString()}
      <span className="text-[10px] font-normal text-muted-foreground"> /hr</span>
    </p>
  ) : (
    <p className="text-xs text-muted-foreground">View pricing</p>
  );
}

export function DashboardPropertyExplorer() {
  const { orgHref, organization } = useCustomerOrganization();
  const session = useAuthSession();
  const [tab, setTab] = useState<CustomerExploreListingMode>("book");

  const spacesQuery = useExploreSpaces(organization.id, {
    enabled: Boolean(session?.accessToken),
  });

  const filtered = useMemo(() => {
    const rows = spacesQuery.data ?? [];
    return sortForExplorer(
      rows.filter(
        (s) =>
          exploreSpaceMatchesListingMode(s, tab) &&
          s.availability !== "unavailable",
      ),
    );
  }, [spacesQuery.data, tab]);

  const preview = useMemo(() => filtered.slice(0, PREVIEW_LIMIT), [filtered]);
  const featured = preview[0];
  const compact = preview.slice(1);

  const thumbsQ = useExploreUnitThumbnailMap(preview.map((s) => s.id));

  const loading = spacesQuery.isPending;
  const error = spacesQuery.isError;

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <Sparkles className="size-4" aria-hidden />
            </span>
            <h2 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
              Property Explorer
            </h2>
          </div>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
            Discover premium spaces for your next meeting or long-term setup. Switch between
            hourly booking and rentals, then open a listing for full details.
          </p>
        </div>

        <div
          className="inline-flex shrink-0 rounded-xl border border-border bg-muted/40 p-1 shadow-inner"
          role="tablist"
          aria-label="Listing type"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "book"}
            className={cn(
              "rounded-lg px-3 py-2 text-xs font-semibold transition-all sm:px-4 sm:text-sm",
              tab === "book"
                ? "bg-card text-foreground shadow-sm ring-1 ring-border"
                : "text-muted-foreground hover:text-foreground",
            )}
            onClick={() => setTab("book")}
          >
            Available for booking
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "rent"}
            className={cn(
              "rounded-lg px-3 py-2 text-xs font-semibold transition-all sm:px-4 sm:text-sm",
              tab === "rent"
                ? "bg-card text-foreground shadow-sm ring-1 ring-border"
                : "text-muted-foreground hover:text-foreground",
            )}
            onClick={() => setTab("rent")}
          >
            Available for rent
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-6 text-center text-sm text-destructive">
          Could not load spaces. Try again from{" "}
          <Link to={orgHref("explore/units")} className="font-medium underline">
            Browse units
          </Link>
          .
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="h-72 animate-pulse rounded-2xl border border-border bg-muted/60 lg:col-span-2" />
            <div className="flex flex-col gap-4">
              <div className="h-36 animate-pulse rounded-2xl border border-border bg-muted/60" />
              <div className="h-36 animate-pulse rounded-2xl border border-border bg-muted/60" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-52 animate-pulse rounded-2xl border border-border bg-muted/50"
              />
            ))}
          </div>
        </div>
      ) : null}

      {!loading && !error && featured ? (
        <>
          <div
            className={cn(
              "grid gap-4",
              compact.length > 0 ? "lg:grid-cols-3" : "",
            )}
          >
            <article
              className={cn(
                "group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-colors hover:border-primary/35 lg:min-h-[280px] lg:flex-row",
                compact.length > 0 ? "lg:col-span-2" : "lg:col-span-1",
              )}
            >
              <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-muted lg:aspect-auto lg:w-[58%] lg:min-h-[280px]">
                {thumbsQ.data?.[featured.id] ? (
                  <ExploreUnitImageFromStoredKey
                    storedKey={thumbsQ.data[featured.id]!}
                    alt={featured.name}
                    className="size-full"
                    imgClassName="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                ) : (
                  <SpacePhotoPlaceholder className="size-full rounded-none" />
                )}
                <span className="absolute left-3 top-3 rounded-full bg-primary px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-primary-foreground shadow-sm">
                  Featured
                </span>
                <span className="absolute right-3 top-3 rounded-md bg-stone-950/75 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur-sm">
                  {tab === "rent" ? "Rent" : "Book"}
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-center gap-3 p-5 sm:p-6">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                    {featured.name}
                  </h3>
                  <p className="mt-2 flex items-start gap-1.5 text-sm text-muted-foreground">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-primary/80" aria-hidden />
                    <span>{locationLine(featured)}</span>
                  </p>
                  {(featured.cityName || featured.countryName) ? (
                    <p className="mt-1 pl-5 text-xs text-muted-foreground/80">
                      {[featured.cityName, featured.countryName].filter(Boolean).join(", ")}
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Users className="size-4 opacity-70" aria-hidden />
                    {featured.capacity} guests
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Ruler className="size-4 opacity-70" aria-hidden />
                    {featured.areaSqm} sqm
                  </span>
                </div>
                <div className="flex flex-wrap items-end justify-between gap-3 border-t border-border/70 pt-4">
                  <PriceHint space={featured} mode={tab} />
                  <Button
                    asChild
                    className="gap-1 rounded-xl bg-primary text-primary-foreground shadow-sm hover:bg-primary/90"
                  >
                    <Link to={orgHref(`explore/${featured.id}`)}>
                      View details
                      <ArrowRight className="size-4" />
                    </Link>
                  </Button>
                </div>
              </div>
            </article>

            {compact.length > 0 ? (
            <div className="flex flex-col gap-4">
              {compact.slice(0, 2).map((space) => {
                const thumbKey = thumbsQ.data?.[space.id];
                const badgeHex = parseHexColor(space.unitTypeColor);
                return (
                  <article
                    key={space.id}
                    className="group flex flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-colors hover:border-primary/35"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                      {thumbKey ? (
                        <ExploreUnitImageFromStoredKey
                          storedKey={thumbKey}
                          alt={space.name}
                          className="size-full"
                          imgClassName="size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                        />
                      ) : (
                        <SpacePhotoPlaceholder className="size-full rounded-none" />
                      )}
                      <div className="absolute right-2 top-2">
                        <span
                          className="rounded-md px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm"
                          style={
                            badgeHex
                              ? { backgroundColor: `${badgeHex}CC` }
                              : { backgroundColor: "rgba(28,25,23,0.65)" }
                          }
                        >
                          {space.type}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col gap-2 p-4">
                      <h3 className="line-clamp-1 text-sm font-semibold text-foreground">
                        {space.name}
                      </h3>
                      <p className="line-clamp-1 text-xs text-muted-foreground">
                        {locationLine(space)}
                        <span className="text-border"> · </span>
                        {space.areaSqm} sqm
                      </p>
                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="mt-auto w-full rounded-xl border-primary/40 text-primary hover:bg-primary/10"
                      >
                        <Link to={orgHref(`explore/${space.id}`)}>View space</Link>
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
            ) : null}
          </div>

          {compact.length > 2 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {compact.slice(2).map((space) => {
                const thumbKey = thumbsQ.data?.[space.id];
                return (
                  <article
                    key={space.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-colors hover:border-primary/35"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                      {thumbKey ? (
                        <ExploreUnitImageFromStoredKey
                          storedKey={thumbKey}
                          alt={space.name}
                          className="size-full"
                          imgClassName="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <SpacePhotoPlaceholder className="size-full rounded-none" />
                      )}
                    </div>
                    <div className="flex flex-1 flex-col gap-2 p-4">
                      <h3 className="line-clamp-1 text-sm font-semibold">{space.name}</h3>
                      <p className="line-clamp-2 text-xs text-muted-foreground">
                        {[space.projectName, `${space.areaSqm} sqm`].filter(Boolean).join(" · ")}
                      </p>
                      <PriceHint space={space} mode={tab} />
                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="mt-1 w-full rounded-xl"
                      >
                        <Link to={orgHref(`explore/${space.id}`)}>View space</Link>
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-border/80 bg-muted/20 px-4 py-3">
            <p className="text-xs text-muted-foreground">
              Showing {preview.length} of {filtered.length}{" "}
              {tab === "book" ? "bookable" : "rentable"} spaces
            </p>
            <Link
              to={orgHref("explore/units")}
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary hover:underline"
            >
              Browse all units
              <ChevronRight className="size-3.5" aria-hidden />
            </Link>
          </div>
          </>
        ) : null}

      {!loading && !error && !featured ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-14 text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-muted">
              <MapPin className="size-5 text-muted-foreground" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                No {tab === "book" ? "bookable" : "rentable"} spaces yet
              </p>
              <p className="max-w-sm text-xs text-muted-foreground">
                When your organization publishes units, they will appear here. You can still open
                the full catalog to check filters.
              </p>
            </div>
            <Button asChild variant="outline" className="rounded-xl">
              <Link to={orgHref("explore/units")}>Open browse units</Link>
            </Button>
          </div>
        ) : null}
    </section>
  );
}
