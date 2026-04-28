import { Link, useParams } from "react-router-dom";
import { Button } from "@repo/ui";
import { ExploreHubNav } from "@customer-app/features/explore/components/ExploreHubNav";
import { ExploreUnitsPanel } from "@customer-app/features/explore/components/ExploreUnitsPanel";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";

export function ExploreProjectUnitsPage() {
  const { orgHref } = useCustomerOrganization();
  const { projectId } = useParams();
  const id = Number(projectId);

  if (!Number.isFinite(id)) {
    return (
      <div className="space-y-4 px-4 pb-8 sm:px-6">
        <ExploreHubNav />
        <p className="text-sm text-muted-foreground">Invalid project.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-8 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Project units
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Switch between Book and Rent to explore this project’s spaces separately.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to={orgHref("explore/projects")}>All projects</Link>
        </Button>
      </div>
      <ExploreHubNav />
      <ExploreUnitsPanel
        scope={{ projectId: id }}
        emptyHint="No units in this project match your filters for this tab."
      />
    </div>
  );
}
