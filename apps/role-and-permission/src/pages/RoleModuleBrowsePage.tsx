import { Link, useParams } from "react-router-dom";
import { RbacPageHeader } from "@role-and-permission/components/RbacPageHeader";
import { RolePermissionsEditor } from "@role-and-permission/features/roles/RolePermissionsEditor";
import { rbacPath } from "@role-and-permission/lib/routes.paths";

/** Standalone deep-link route. List actions open permissions in a dialog instead. */
export function RoleModuleBrowsePage() {
  const { roleId: roleIdParam = "" } = useParams();
  const roleId = Number(roleIdParam);

  if (!Number.isFinite(roleId)) {
    return (
      <div className="space-y-4">
        <RbacPageHeader
          title="Invalid role"
          description="Role id in the URL is not a number."
        />
        <Link
          to={rbacPath.roleList()}
          className="text-sm font-medium text-amber-800 hover:underline"
        >
          Back to roles
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <RbacPageHeader
        breadcrumbs={[
          { label: "Roles", to: rbacPath.roleList() },
          { label: `Role #${roleId}` },
        ]}
        title="Module & permissions"
        description="Pick a module, toggle permissions, then save."
      />
      <RolePermissionsEditor roleId={roleId} />
    </div>
  );
}
