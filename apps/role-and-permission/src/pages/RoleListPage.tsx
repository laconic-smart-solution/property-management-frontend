import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@repo/ui";
import { Plus } from "lucide-react";
import { RbacPageHeader } from "@role-and-permission/components/RbacPageHeader";
import { CreateRoleDialog } from "@role-and-permission/features/roles/CreateRoleDialog";
import { useMockRoles } from "@role-and-permission/features/roles/MockRolesContext";
import { rbacPath } from "@role-and-permission/lib/routes.paths";

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function RoleListPage() {
  const { roles } = useMockRoles();
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <RbacPageHeader
          title="Roles"
          description="Create roles, then open a role to pick a product module and assign permissions with checkboxes (mock data)."
        />
        <Button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="shrink-0 gap-1.5"
        >
          <Plus className="h-4 w-4" aria-hidden />
          Create role
        </Button>
      </div>

      <div className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
        <table className="w-full min-w-[28rem] text-left text-sm">
          <thead className="border-b border-stone-200 bg-stone-50/80 text-stone-600">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="hidden px-4 py-3 font-medium sm:table-cell">
                Description
              </th>
              <th className="w-0 whitespace-nowrap px-4 py-3 font-medium">
                Created
              </th>
            </tr>
          </thead>
          <tbody>
            {roles.length === 0 ? (
              <tr>
                <td
                  colSpan={3}
                  className="px-4 py-8 text-center text-stone-500"
                >
                  No roles yet. Create one to get started.
                </td>
              </tr>
            ) : (
              roles.map((r) => (
                <tr
                  key={r.id}
                  className="border-b border-stone-100 last:border-0"
                >
                  <td className="px-4 py-3">
                    <Link
                      to={rbacPath.roleDetail(r.id)}
                      className="font-medium text-amber-900 hover:underline"
                    >
                      {r.name}
                    </Link>
                    <p className="mt-0.5 text-stone-500 sm:hidden">
                      {r.description || "—"}
                    </p>
                  </td>
                  <td className="hidden max-w-md px-4 py-3 text-stone-600 sm:table-cell">
                    {r.description || "—"}
                  </td>
                  <td className="px-4 py-3 text-stone-500">
                    {formatDate(r.createdAt)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <CreateRoleDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
