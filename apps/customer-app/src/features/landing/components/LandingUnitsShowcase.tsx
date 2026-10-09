import { Link } from "react-router-dom";
import { ArrowRight, MapPin } from "lucide-react";
import { Button, Skeleton } from "@repo/ui";
import { ExploreUnitImageFromStoredKey } from "@customer-app/features/explore/components/ExploreUnitImageFromStoredKey";
import { SpacePhotoPlaceholder } from "@customer-app/features/explore/components/SpacePhotoPlaceholder";
import { appHref } from "@customer-app/shared/lib/app-href";
import {
  useExploreUnitThumbnailMap,
  useLandingUnitsPreview,
} from "@customer-app/shared/queries/customer-explore.query";

export function LandingUnitsShowcase() {
  const previewQuery = useLandingUnitsPreview();
  const spaces = previewQuery.data ?? [];
  const thumbQuery = useExploreUnitThumbnailMap(spaces.map((s) => s.id));
  const thumbs = thumbQuery.data ?? {};

  if (previewQuery.isPending) {
    return (
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="overflow-hidden rounded-2xl border border-border/70 bg-background"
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
      <p className="mt-8 text-sm text-muted-foreground">
        Spaces will appear here when your property catalog is available.
      </p>
    );
  }

  const ordered = [...spaces].sort((a, b) => {
    const aHas = thumbs[a.id] ? 0 : 1;
    const bHas = thumbs[b.id] ? 0 : 1;
    return aHas - bHas;
  });

  return (
    <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {ordered.map((s) => {
        const thumbKey = thumbs[s.id];
        const location = [s.buildingName, s.cityName].filter(Boolean).join(" · ");
        return (
          <Link
            key={s.id}
            to={appHref(`explore/${s.id}`)}
            className="group flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-background shadow-sm transition hover:border-primary/40 hover:shadow-md"
          >
            <div className="relative aspect-[16/10] bg-muted">
              {thumbKey ? (
                <ExploreUnitImageFromStoredKey
                  storedKey={thumbKey}
                  alt=""
                  className="size-full"
                  imgClassName=" aspect-[16/10] object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              ) : (
                <SpacePhotoPlaceholder className="size-full" title={s.name} />
              )}
            </div>
            <div className="flex flex-1 flex-col p-4">
              <p className="font-semibold text-foreground line-clamp-1">{s.name}</p>
              {location ? (
                <p className="mt-1 flex items-start gap-1 text-xs text-muted-foreground line-clamp-1">
                  <MapPin className="mt-0.5 size-3 shrink-0" aria-hidden />
                  <span>{location}</span>
                </p>
              ) : null}
              {s.type ? (
                <p className="mt-1 text-xs text-muted-foreground">{s.type}</p>
              ) : null}
              <p className="mt-auto pt-3 text-sm font-semibold text-[#8B6520]">
                From ฿{s.hourlyThb.toLocaleString()}/hr
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export function LandingUnitsShowcaseFooter() {
  return (
    <div className="mt-8 flex justify-center">
      <Button size="lg" variant="outline" asChild>
        <Link to={appHref("explore/units")}>
          Browse all spaces
          <ArrowRight className="ml-1 size-4" />
        </Link>
      </Button>
    </div>
  );
}
