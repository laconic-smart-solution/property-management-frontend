import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  showToast,
} from "@repo/ui";
import { MoreHorizontal, Plus, Shield } from "lucide-react";
import { readOrganizationIdFromCookie } from "@repo/auth-shared";
import { RbacPageHeader } from "@role-and-permission/components/RbacPageHeader";
import { postRolesPageable } from "@role-and-permission/shared/api/lily-rbac-api";
import type { RoleSummaryDto } from "@role-and-permission/shared/types/rp-api.types";

const CreateRoleDialog = lazy(async () => {
  const m = await import("@role-and-permission/features/roles/CreateRoleDialog");
  return { default: m.CreateRoleDialog };
});

const RolePermissionsDialog = lazy(async () => {
  const m = await import(
    "@role-and-permission/features/roles/RolePermissionsDialog"
  );
  return { default: m.RolePermissionsDialog };
});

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

function shouldIgnoreRowClickTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    Boolean(
      target.closest(
        "a, button, input, select, textarea, [role='button'], [role='menuitem']",
      ),
    )
  );
}

type ManagingRole = { id: number; name: string };

export function RoleListPage() {
  const [roles, setRoles] = useState<RoleSummaryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [managing, setManaging] = useState<ManagingRole | null>(null);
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

  const openPermissions = (role: RoleSummaryDto | ManagingRole) => {
    setManaging({
      id: role.id,
      name: "name" in role && role.name ? role.name : `Role #${role.id}`,
    });
  };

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
              <th className="w-px px-4 py-3 font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-8 text-center text-stone-500"
                >
                  Loading…
                </td>
              </tr>
            ) : roles.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-8 text-center text-stone-500"
                >
                  No roles found for this organization.
                </td>
              </tr>
            ) : (
              roles.map((r) => (
                <tr
                  key={r.id}
                  aria-label={`Manage permissions for ${r.name}`}
                  className="cursor-pointer border-b border-stone-100 transition-colors last:border-0 hover:bg-stone-100"
                  onClick={(e) => {
                    if (shouldIgnoreRowClickTarget(e.target)) return;
                    openPermissions(r);
                  }}
                >
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      className="text-left font-medium text-amber-900 hover:underline"
                      onClick={() => openPermissions(r)}
                    >
                      {r.name}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-stone-600">
                    {r.systemRole ? "Yes" : "No"}
                  </td>
                  <td className="px-4 py-3 text-stone-500">
                    {formatDate(r.createdAt)}
                  </td>
                  <td className="px-2 py-2 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="size-8"
                          aria-label="Actions"
                        >
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem onSelect={() => openPermissions(r)}>
                          <Shield className="mr-2 size-3.5" aria-hidden />
                          Manage permissions
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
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

      {createOpen ? (
        <Suspense fallback={null}>
          <CreateRoleDialog
            open
            onOpenChange={(o) => {
              if (!o) setCreateOpen(false);
            }}
            organizationId={
              Number.isFinite(organizationId) ? organizationId : null
            }
            onCreated={(role) => {
              void load();
              setManaging(role);
              setCreateOpen(false);
            }}
          />
        </Suspense>
      ) : null}

      {managing ? (
        <Suspense fallback={null}>
          <RolePermissionsDialog
            open
            roleId={managing.id}
            roleName={managing.name}
            onOpenChange={(o) => {
              if (!o) setManaging(null);
            }}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
