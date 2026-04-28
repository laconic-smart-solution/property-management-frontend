import { Navigate, Link, useParams } from "react-router-dom";
import { ErrorState, Skeleton } from "@repo/ui";
import { parseRouteId } from "@property-management/lib/parse-route-id";
import { getApiErrorMessage } from "@property-management/lib/get-api-error-message";
import { usePrtyUnit } from "@property-management/shared/queries/prty-unit.query";
import { usePrtyFloor } from "@property-management/shared/queries/prty-floor.query";
import { usePrtyBuilding } from "@property-management/shared/queries/prty-building.query";

export function UnitDetailRedirectPage() {
  const { unitId: unitIdParam = "" } = useParams();
  const unitId = parseRouteId(unitIdParam);

  const unitQuery = usePrtyUnit(unitId);
  const floorId = unitQuery.data?.floorId;
  const floorQuery = usePrtyFloor(floorId, { enabled: floorId != null });
  const buildingId = floorQuery.data?.buildingId;
  const buildingQuery = usePrtyBuilding(buildingId, { enabled: buildingId != null });
  const projectId = buildingQuery.data?.projectId;

  if (unitId == null) {
    return (
      <ErrorState
        variant="muted"
        title="Invalid link"
        description="Missing or invalid unit id."
      >
        <Link to="/properties" className="text-sm font-medium text-primary hover:underline">
          Back to properties
        </Link>
      </ErrorState>
    );
  }

  if (unitQuery.isPending || floorQuery.isPending || buildingQuery.isPending) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full rounded-lg" />
      </div>
    );
  }

  if (unitQuery.isError) {
    return (
      <ErrorState
        title="Could not resolve unit"
        description={getApiErrorMessage(unitQuery.error)}
        onRetry={() => void unitQuery.refetch()}
      />
    );
  }
  if (floorQuery.isError) {
    return (
      <ErrorState
        title="Could not resolve floor"
        description={getApiErrorMessage(floorQuery.error)}
        onRetry={() => void floorQuery.refetch()}
      />
    );
  }
  if (buildingQuery.isError) {
    return (
      <ErrorState
        title="Could not resolve building"
        description={getApiErrorMessage(buildingQuery.error)}
        onRetry={() => void buildingQuery.refetch()}
      />
    );
  }

  if (projectId == null || buildingId == null || floorId == null) {
    return (
      <ErrorState
        variant="muted"
        title="Unit hierarchy not found"
        description="Could not resolve project/building/floor path for this unit."
      >
        <Link to="/properties" className="text-sm font-medium text-primary hover:underline">
          Back to properties
        </Link>
      </ErrorState>
    );
  }

  return (
    <Navigate
      to={`/properties/${projectId}/buildings/${buildingId}/floors/${floorId}/units/${unitId}`}
      replace
    />
  );
}
