import { Navigate, Link, useParams } from "react-router-dom";
import { ErrorState, Skeleton } from "@repo/ui";
import { parseRouteId } from "@property-management/lib/parse-route-id";
import { getApiErrorMessage } from "@property-management/lib/get-api-error-message";
import { usePrtyBuilding } from "@property-management/shared/queries/prty-building.query";

export function BuildingDetailRedirectPage() {
  const { buildingId: buildingIdParam = "" } = useParams();
  const buildingId = parseRouteId(buildingIdParam);
  const buildingQuery = usePrtyBuilding(buildingId);
  const projectId = buildingQuery.data?.projectId;

  if (buildingId == null) {
    return (
      <ErrorState
        variant="muted"
        title="Invalid link"
        description="Missing or invalid building id."
      >
        <Link to="/properties" className="text-sm font-medium text-primary hover:underline">
          Back to properties
        </Link>
      </ErrorState>
    );
  }

  if (buildingQuery.isPending) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full rounded-lg" />
      </div>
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

  if (projectId == null) {
    return (
      <ErrorState
        variant="muted"
        title="Building hierarchy not found"
        description="Could not resolve project path for this building."
      >
        <Link to="/properties" className="text-sm font-medium text-primary hover:underline">
          Back to properties
        </Link>
      </ErrorState>
    );
  }

  return <Navigate to={`/properties/${projectId}/buildings/${buildingId}`} replace />;
}

