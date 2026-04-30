import { PageHeader } from "@/components/shell/PageHeader";
import { OrganizationManagementView } from "@/features/organizations/OrganizationManagementView";

export function OrganizationsListPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: "Organization management" }]}
        title="Organizations"
        description="Create and manage workspaces. The active organization sets API context for this admin session."
      />
      <OrganizationManagementView />
    </div>
  );
}
