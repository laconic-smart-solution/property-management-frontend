import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Pagination,
  showToast,
  TableSkeletonRows,
} from "@repo/ui";
import { useDebounce } from "@repo/hooks";
import { MoreHorizontal, Plus, Search, Shield, ShieldCheck } from "lucide-react";
import { readOrganizationIdFromCookie } from "@repo/auth-shared";
import { RbacPageHeader } from "@role-and-permission/components/RbacPageHeader";
import { postRolesPageable } from "@role-and-permission/shared/api/lily-rbac-api";
import type { RoleSummaryDto } from "@role-and-permission/shared/types/rp-api.types";

const AVATAR_PALETTE = [
  { bg: "bg-amber-100", text: "text-amber-800" },
  { bg: "bg-indigo-100", text: "text-indigo-800" },
  { bg: "bg-teal-100", text: "text-teal-800" },
  { bg: "bg-rose-100", text: "text-rose-800" },
  { bg: "bg-stone-200", text: "text-stone-700" },
];

/** Deterministic per-role avatar color, so the same role always gets the same tint across reloads. */
function avatarStyleFor(id: number) {
  return AVATAR_PALETTE[id % AVATAR_PALETTE.length]!;
}

function initialFor(name: string) {
  return name.trim().charAt(0).toUpperCase() || "?";
}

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

type TypeFilter = "all" | "system" | "custom";

export function RoleListPage() {
  const [roles, setRoles] = useState<RoleSummaryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [managing, setManaging] = useState<ManagingRole | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const search = useDebounce(searchInput, 300);

  const orgRaw = readOrganizationIdFromCookie();
  const organizationId =
    orgRaw != null && orgRaw.trim() !== "" ? Number(orgRaw) : NaN;

  const systemRoleFilter = useMemo(() => {
    if (typeFilter === "system") return true;
    if (typeFilter === "custom") return false;
    return null;
  }, [typeFilter]);

  // Any filter change invalidates the current page.
  useEffect(() => {
    setPageNumber(1);
  }, [search, typeFilter]);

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
        pageSize,
        sortBy: "createdAt",
        sortOrder: "DESC",
        filter: {
          organizationId,
          name: search.trim() || undefined,
          systemRole: systemRoleFilter,
        },
      });
      setRoles(data);
      setTotalPages(meta?.totalPages ?? 1);
      setTotalCount(meta?.totalElements ?? data.length);
    } catch (e) {
      showToast.error({
        title: "Could not load roles",
        description: e instanceof Error ? e.message : "Unknown error",
      });
      setRoles([]);
    } finally {
      setLoading(false);
    }
  }, [organizationId, pageNumber, pageSize, search, systemRoleFilter]);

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

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone-400"
            aria-hidden
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search roles…"
            className="w-full rounded-lg border border-stone-200 bg-white py-2 pr-3 pl-9 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-100 focus:outline-none"
          />
        </div>
        <div className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 p-1">
          {(
            [
              { value: "all", label: "All" },
              { value: "system", label: "System" },
              { value: "custom", label: "Custom" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setTypeFilter(opt.value)}
              className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                typeFilter === opt.value
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-500 hover:text-stone-800"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
        <table className="w-full min-w-[28rem] text-left text-sm">
          <thead className="border-b border-stone-200 bg-stone-50/80 text-stone-600">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="w-0 whitespace-nowrap px-4 py-3 font-medium">
                Created
              </th>
              <th className="w-px px-4 py-3 font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody aria-busy={loading || undefined}>
            {loading ? (
              <TableSkeletonRows columnCount={4} rowCount={8} />
            ) : roles.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-8 text-center text-stone-500"
                >
                  {searchInput || typeFilter !== "all"
                    ? "No roles match your search or filter."
                    : "No roles found for this organization."}
                </td>
              </tr>
            ) : (
              roles.map((r) => {
                const avatar = avatarStyleFor(r.id);
                return (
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
                        className="flex items-center gap-2.5 text-left"
                        onClick={() => openPermissions(r)}
                      >
                        <span
                          className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${avatar.bg} ${avatar.text}`}
                          aria-hidden
                        >
                          {initialFor(r.name)}
                        </span>
                        <span className="font-medium text-amber-900 hover:underline">{r.name}</span>
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          r.systemRole
                            ? "bg-stone-100 text-stone-600"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {r.systemRole ? <ShieldCheck className="size-3" aria-hidden /> : null}
                        {r.systemRole ? "System" : "Custom"}
                      </span>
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
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {roles.length > 0 ? (
        <div className="flex flex-col gap-3 border-t border-stone-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            Showing <span className="font-medium text-foreground">{totalCount === 0 ? 0 : (pageNumber - 1) * pageSize + 1}–{Math.min(pageNumber * pageSize, totalCount)}</span> of{" "}
            <span className="font-medium text-foreground">{totalCount}</span> roles
          </p>
          <Pagination
            page={pageNumber}
            totalPages={totalPages}
            onPageChange={setPageNumber}
            pageSize={pageSize}
            onPageSizeChange={(sz) => {
              setPageSize(sz);
              setPageNumber(1);
            }}
            pageSizeOptions={[10, 20, 50]}
            disabled={loading}
          />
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
