import { Link } from "react-router-dom";
import { ArrowRight, MapPin } from "lucide-react";
import { Button, Skeleton } from "@repo/ui";
import { ExploreUnitImageFromStoredKey } from "@customer-app/features/explore/components/ExploreUnitImageFromStoredKey";
import { SpacePhotoPlaceholder } from "@customer-app/features/explore/components/SpacePhotoPlaceholder";
import {
  useExploreUnitThumbnailMap,
  useLandingUnitsPreview,
} from "@customer-app/shared/queries/customer-explore.query";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";

export function LandingUnitsShowcase() {
  const { orgHref } = useCustomerOrganization();
  const previewQuery = useLandingUnitsPreview();
  const spaces = previewQuery.data ?? [];
  const thumbQuery = useExploreUnitThumbnailMap(spaces.map((s) => s.id));

  if (previewQuery.isPending) {
    return (
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
          >
            <Skeleton className="aspect-[4/3] w-full rounded-none" />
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
      <p className="mt-8 text-center text-sm text-muted-foreground">
        Spaces will appear here when your property catalog is available.
      </p>
    );
  }

  const thumbs = thumbQuery.data ?? {};

  return (
    <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {spaces.map((s) => {
        const thumbKey = thumbs[s.id];
        return (
          <Link
            key={s.id}
            to={orgHref(`explore/${s.id}`)}
            className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="relative aspect-[4/3] bg-muted">
              {thumbKey ? (
                <ExploreUnitImageFromStoredKey
                  storedKey={thumbKey}
                  alt=""
                  className="size-full"
                  imgClassName="size-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              ) : (
                <SpacePhotoPlaceholder className="size-full" title={s.name} />
              )}
            </div>
            <div className="flex flex-1 flex-col p-4">
              <p className="font-semibold text-foreground line-clamp-1">{s.name}</p>
              <p className="mt-1 flex items-start gap-1 text-xs text-muted-foreground line-clamp-2">
                <MapPin className="mt-0.5 size-3 shrink-0" aria-hidden />
                <span>
                  {s.buildingName}
                  {s.cityName ? ` · ${s.cityName}` : ""}
                </span>
              </p>
              <p className="mt-2 text-xs text-muted-foreground">{s.type}</p>
              <p className="mt-1 text-sm font-medium text-primary">
                From ฿{s.hourlyThb.toLocaleString()}/hr
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary group-hover:underline">
                View space
                <ArrowRight className="size-3" aria-hidden />
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export function LandingUnitsShowcaseFooter() {
  const { orgHref } = useCustomerOrganization();
  return (
    <div className="mt-8 flex justify-center">
      <Button size="lg" variant="outline" asChild>
        <Link to={orgHref("explore/units")}>Browse all spaces</Link>
      </Button>
    </div>
  );
}
