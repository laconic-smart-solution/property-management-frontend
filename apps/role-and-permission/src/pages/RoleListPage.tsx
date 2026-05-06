import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button, showToast } from "@repo/ui";
import { Plus } from "lucide-react";
import { readOrganizationIdFromCookie } from "@repo/auth-shared";
import { RbacPageHeader } from "@role-and-permission/components/RbacPageHeader";
import { CreateRoleDialog } from "@role-and-permission/features/roles/CreateRoleDialog";
import { rbacPath } from "@role-and-permission/lib/routes.paths";
import { postRolesPageable } from "@role-and-permission/shared/api/lily-rbac-api";
import type { RoleSummaryDto } from "@role-and-permission/shared/types/rp-api.types";

function formatDate(iso: string | undefined) {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function RoleListPage() {
  const [roles, setRoles] = useState<RoleSummaryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const orgRaw = readOrganizationIdFromCookie();
  const organizationId =
    orgRaw != null && orgRaw.trim() !== "" ? Number(orgRaw) : NaN;

  const load = useCallback(async () => {
    if (!Number.isFinite(organizationId)) {
      setRoles([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data, meta } = await postRolesPageable({
        pageNumber,
        pageSize: 20,
        sortBy: "createdAt",
        sortOrder: "DESC",
        filter: { organizationId },
      });
      setRoles(data);
      setTotalPages(meta?.totalPages ?? 1);
    } catch (e) {
      showToast.error({
        title: "Could not load roles",
        description: e instanceof Error ? e.message : "Unknown error",
      });
      setRoles([]);
    } finally {
      setLoading(false);
    }
  }, [organizationId, pageNumber]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <RbacPageHeader
          title="Roles"
          description="Create roles and assign permissions per module (Lily API)."
        />
        <Button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="shrink-0 gap-1.5"
          disabled={!Number.isFinite(organizationId)}
        >
          <Plus className="h-4 w-4" aria-hidden />
          Create role
        </Button>
      </div>

      {!Number.isFinite(organizationId) ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          Select an organization in the shell header to list and create roles
          for that tenant.
        </p>
      ) : null}

      <div className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
        <table className="w-full min-w-[28rem] text-left text-sm">
          <thead className="border-b border-stone-200 bg-stone-50/80 text-stone-600">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">System</th>
              <th className="w-0 whitespace-nowrap px-4 py-3 font-medium">
                Created
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={3}
                  className="px-4 py-8 text-center text-stone-500"
                >
                  Loading…
                </td>
              </tr>
            ) : roles.length === 0 ? (
              <tr>
                <td
                  colSpan={3}
                  className="px-4 py-8 text-center text-stone-500"
                >
                  No roles found for this organization.
                </td>
              </tr>
            ) : (
              roles.map((r) => (
                <tr
                  key={r.id}
                  className="border-b border-stone-100 transition-colors last:border-0 hover:bg-stone-100"
                >
                  <td className="px-4 py-3">
                    <Link
                      to={rbacPath.roleDetail(String(r.id))}
                      className="font-medium text-amber-900 hover:underline"
                    >
                      {r.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-stone-600">
                    {r.systemRole ? "Yes" : "No"}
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

      {totalPages > 1 ? (
        <div className="flex items-center justify-end gap-2 text-sm">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pageNumber <= 1 || loading}
            onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <span className="text-stone-600">
            Page {pageNumber} / {totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pageNumber >= totalPages || loading}
            onClick={() => setPageNumber((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      ) : null}

      <CreateRoleDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        organizationId={Number.isFinite(organizationId) ? organizationId : null}
        onCreated={() => void load()}
      />
    </div>
  );
}
