import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import { prtyFloorService } from "@property-management/shared/services/prty-floor.service";
import { ExploreHubNav } from "@customer-app/features/explore/components/ExploreHubNav";
import { ExploreUnitsPanel } from "@customer-app/features/explore/components/ExploreUnitsPanel";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";

function floorTitle(displayName: string | undefined, floorNumber: number | undefined) {
  const name = displayName?.trim();
  if (name) return name;
  if (floorNumber != null && Number.isFinite(floorNumber)) return `Floor ${floorNumber}`;
  return "Floor";
}

export function ExploreFloorUnitsPage() {
  const { orgHref } = useCustomerOrganization();
  const { floorId } = useParams();
  const id = Number(floorId);
  const floorQ = useQuery({
    queryKey: [...customerKeys.explore.all(), "floor-detail", id] as const,
    queryFn: () => prtyFloorService.getById(id),
    enabled: Number.isFinite(id),
  });

  const title = floorQ.data
    ? floorTitle(floorQ.data.displayName, floorQ.data.floorNumber)
    : Number.isFinite(id)
      ? `Floor ${id}`
      : "Floor";

  const floorError =
    floorQ.isError && Number.isFinite(id)
      ? extractApiErrorMessage(floorQ.error)
      : null;

  if (!Number.isFinite(id)) {
    return (
      <div className="space-y-4 pb-8">
        <ExploreHubNav />
        <p className="text-sm text-muted-foreground">Invalid floor.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-8 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {floorQ.data?.buildingCode
              ? `Building code ${floorQ.data.buildingCode}`
              : "Units on this floor."}
          </p>
          {floorError ? (
            <p className="mt-2 text-sm text-destructive">{floorError}</p>
          ) : null}
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to={orgHref("explore/floors")}>All floors</Link>
        </Button>
      </div>
      <ExploreHubNav />
      <ExploreUnitsPanel
        scope={{ floorId: id }}
        emptyHint="No units on this floor match your filters for this tab."
      />
    </div>
  );
}
