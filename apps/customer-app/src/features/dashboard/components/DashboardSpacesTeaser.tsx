import { useMemo } from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { ChevronRight, MapPin, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@repo/ui";
import { ExploreUnitImageFromStoredKey } from "@customer-app/features/explore/components/ExploreUnitImageFromStoredKey";
import { SpacePhotoPlaceholder } from "@customer-app/features/explore/components/SpacePhotoPlaceholder";
import { exploreSpaceListPrice } from "@customer-app/features/explore/lib/explore-space-price";
import { exploreSpaceMatchesListingMode } from "@customer-app/features/explore/lib/customer-explore-unit-filter";
import type { ExploreSpace } from "@customer-app/features/explore/lib/explore-spaces";
import {
  useExploreSpaces,
  useExploreUnitThumbnailMap,
} from "@customer-app/shared/queries/customer-explore.query";

import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";

const TEASER_LIMIT = 4;
/** Home teaser always uses book/hourly pricing (no Book/Rent tabs). */
const TEASER_MODE = "book" as const;

function locationLine(space: ExploreSpace): string {
  return [space.projectName, space.buildingName, space.floorLabel]
    .filter(Boolean)
    .join(" · ");
}

function sortForTeaser(list: ExploreSpace[]): ExploreSpace[] {
  return [...list].sort((a, b) => {
    const ao =
      a.availability === "available" ? 0 : a.availability === "limited" ? 1 : 2;
    const bo =
      b.availability === "available" ? 0 : b.availability === "limited" ? 1 : 2;
    if (ao !== bo) return ao - bo;
    return b.areaSqm - a.areaSqm;
  });
}

function HourlyPrice({ space }: { space: ExploreSpace }) {
  const p = exploreSpaceListPrice(space, TEASER_MODE);
  if (p != null) {
    return (
      <p className="text-sm font-semibold text-foreground">
        ฿{p.toLocaleString()}
        <span className="text-[10px] font-normal text-muted-foreground"> /hr</span>
      </p>
    );
  }
  return <p className="text-xs text-muted-foreground">View pricing</p>;
}

/**
 * Compact Home teaser: up to 3 bookable spaces with hourly price + Browse all.
 * Replaces the full Property Explorer (no Book/Rent tabs) on /dashboard.
 */
export function DashboardSpacesTeaser() {  const session = useAuthSession();

  const spacesQuery = useExploreSpaces({
    enabled: Boolean(session?.accessToken),
  });

  const preview = useMemo(() => {
    const rows = spacesQuery.data ?? [];
    return sortForTeaser(
      rows.filter(
        (s) =>
          exploreSpaceMatchesListingMode(s, TEASER_MODE) &&
          s.availability !== "unavailable",
      ),
    ).slice(0, TEASER_LIMIT);
  }, [spacesQuery.data]);

  const thumbsQ = useExploreUnitThumbnailMap(preview.map((s) => s.id));

  // isLoading (not isPending) so a disabled/idle query does not hang forever.
  const loading = spacesQuery.isLoading;
  const error = spacesQuery.isError;

  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <Sparkles className="size-4" aria-hidden />
            </span>
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Spaces for you
            </h2>
          </div>
          <p className="text-sm text-muted-foreground">
            A few bookable spaces to get you started — hourly rates shown.
          </p>
        </div>
        <Link
          to={appHref("explore/units")}
          className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-primary hover:underline"
        >
          Browse all
          <ChevronRight className="size-3.5" aria-hidden />
        </Link>
      </div>

      {error ? (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-6 text-center text-sm text-destructive">
          Could not load spaces.{" "}
          <Link to={appHref("explore/units")} className="font-medium underline">
            Browse all
          </Link>
        </div>
      ) : null}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-52 animate-pulse rounded-2xl border border-border bg-muted/50"
            />
          ))}
        </div>
      ) : null}

      {!loading && !error && preview.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {preview.map((space) => {
            const thumbKey = thumbsQ.data?.[space.id];
            return (
              <Link
                key={space.id}
                to={appHref(`explore/${space.id}`)}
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
                    <SpacePhotoPlaceholder
                      className="size-full rounded-none"
                      title={space.name}
                    />
                  )}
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
                  <HourlyPrice space={space} />
                  <span className="mt-1 inline-flex h-8 w-full items-center justify-center rounded-xl border border-border bg-background text-xs font-medium text-foreground group-hover:bg-accent/40">
                    View space
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : null}

      {!loading && !error && preview.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-10 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-muted">
            <MapPin className="size-5 text-muted-foreground" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">
              No bookable spaces yet
            </p>
            <p className="max-w-sm text-xs text-muted-foreground">
              When your organization publishes units, they will appear here.
            </p>
          </div>
          <Button asChild variant="outline" className="rounded-xl">
            <Link to={appHref("explore/units")}>Book a space</Link>
          </Button>
        </div>
      ) : null}
    </section>
  );
}