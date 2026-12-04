import { Link } from "react-router-dom";
import { ArrowRight, MapPin, Ruler, Users } from "lucide-react";
import { Button, Skeleton } from "@repo/ui";
import { ExploreUnitImageFromStoredKey } from "@customer-app/features/explore/components/ExploreUnitImageFromStoredKey";
import { SpacePhotoPlaceholder } from "@customer-app/features/explore/components/SpacePhotoPlaceholder";
import type { CustomerExploreListingMode } from "@customer-app/features/explore/lib/customer-explore-unit-filter";
import { exploreSpaceListPrice } from "@customer-app/features/explore/lib/explore-space-price";
import { appHref } from "@customer-app/shared/lib/app-href";
import {
  useExploreUnitThumbnailMap,
  useLandingUnitsPreview,
} from "@customer-app/shared/queries/customer-explore.query";

export function LandingUnitsShowcase({
  mode = "book",
}: {
  mode?: CustomerExploreListingMode;
}) {
  const previewQuery = useLandingUnitsPreview(mode);
  const spaces = (previewQuery.data ?? []).slice(0, 4);
  const thumbQuery = useExploreUnitThumbnailMap(spaces.map((s) => s.id));
  const thumbs = thumbQuery.data ?? {};

  if (previewQuery.isPending) {
    return (
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="overflow-hidden rounded-2xl border border-border bg-card"
          >
            <Skeleton className="aspect-[16/10] w-full rounded-none" />
            <div className="space-y-2 p-4">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (previewQuery.isError || spaces.length === 0) {
    return (
      <p className="mt-8 rounded-2xl border border-dashed border-border bg-card/60 p-8 text-center text-sm text-muted-foreground">
        {mode === "rent"
          ? "No spaces are listed for monthly rent right now."
          : "Spaces will appear here when the catalog is available."}
      </p>
    );
  }

  return (
    <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {spaces.map((s) => {
        const thumbKey = thumbs[s.id];
        const location = [s.buildingName, s.cityName].filter(Boolean).join(" · ");
        const price = exploreSpaceListPrice(s, mode);
        return (
          <Link
            key={s.id}
            to={appHref(`explore/${s.id}`)}
            className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition hover:border-primary/40 hover:shadow-md"
          >
            <div className="relative aspect-[16/10] bg-muted">
              {thumbKey ? (
                <ExploreUnitImageFromStoredKey
                  storedKey={thumbKey}
                  alt=""
                  className="size-full"
                  imgClassName="aspect-[16/10] object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              ) : (
                <SpacePhotoPlaceholder className="size-full" title={s.name} />
              )}
              {s.type ? (
                <span className="absolute right-2.5 top-2.5 rounded-md bg-foreground/70 px-2 py-1 text-[10px] font-semibold text-background backdrop-blur-sm">
                  {s.type}
                </span>
              ) : null}
            </div>
            <div className="flex flex-1 flex-col p-4">
              <p className="line-clamp-1 font-semibold text-foreground">{s.name}</p>
              {location ? (
                <p className="mt-1 flex items-start gap-1 text-xs text-muted-foreground">
                  <MapPin className="mt-0.5 size-3 shrink-0" aria-hidden />
                  <span className="line-clamp-1">{location}</span>
                </p>
              ) : null}
              <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Users className="size-3" aria-hidden />
                  {s.capacity}
                </span>
                <span className="flex items-center gap-1">
                  <Ruler className="size-3" aria-hidden />
                  {s.areaSqm} sqm
                </span>
              </div>
              <p className="mt-auto pt-4 text-sm font-semibold tabular-nums text-foreground">
                {price != null ? (
                  <>
                    ฿{price.toLocaleString()}
                    <span className="text-xs font-normal text-muted-foreground">
                      {mode === "rent" ? " / month" : " / hr"}
                    </span>
                  </>
                ) : (
                  <span className="text-xs font-medium text-muted-foreground">
                    See details for pricing
                  </span>
                )}
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export function LandingUnitsShowcaseFooter({
  mode = "book",
}: {
  mode?: CustomerExploreListingMode;
}) {
  return (
    <div className="mt-8 flex justify-center">
      <Button size="lg" variant="outline" asChild>
        <Link to={`${appHref("explore/units")}${mode === "rent" ? "?mode=rent" : ""}`}>
          Browse all spaces
          <ArrowRight className="ml-1 size-4" />
        </Link>
      </Button>
    </div>
  );
}
