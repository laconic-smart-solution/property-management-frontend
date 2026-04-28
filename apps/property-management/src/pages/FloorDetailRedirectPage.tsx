import { Navigate, Link, useParams } from "react-router-dom";
import { ErrorState, Skeleton } from "@repo/ui";
import { parseRouteId } from "@property-management/lib/parse-route-id";
import { getApiErrorMessage } from "@property-management/lib/get-api-error-message";
import { usePrtyFloor } from "@property-management/shared/queries/prty-floor.query";
import { usePrtyBuilding } from "@property-management/shared/queries/prty-building.query";

export function FloorDetailRedirectPage() {
  const { floorId: floorIdParam = "" } = useParams();
  const floorId = parseRouteId(floorIdParam);

  const floorQuery = usePrtyFloor(floorId);
  const buildingId = floorQuery.data?.buildingId;
  const buildingQuery = usePrtyBuilding(buildingId, { enabled: buildingId != null });
  const projectId = buildingQuery.data?.projectId;

  if (floorId == null) {
    return (
      <ErrorState
        variant="muted"
        title="Invalid link"
        description="Missing or invalid floor id."
      >
        <Link to="/properties" className="text-sm font-medium text-primary hover:underline">
          Back to properties
        </Link>
      </ErrorState>
    );
  }

  if (floorQuery.isPending || buildingQuery.isPending) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full rounded-lg" />
      </div>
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

  if (projectId == null || buildingId == null) {
    return (
      <ErrorState
        variant="muted"
        title="Floor hierarchy not found"
        description="Could not resolve project/building path for this floor."
      >
        <Link to="/properties" className="text-sm font-medium text-primary hover:underline">
          Back to properties
        </Link>
      </ErrorState>
    );
  }

  return <Navigate to={`/properties/${projectId}/buildings/${buildingId}/floors/${floorId}`} replace />;
}

