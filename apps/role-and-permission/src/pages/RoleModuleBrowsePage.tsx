import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { readOrganizationIdFromCookie } from "@repo/auth-shared";
import { Button, Checkbox, cn, showToast } from "@repo/ui";
import { RbacPageHeader } from "@role-and-permission/components/RbacPageHeader";
import { rbacPath } from "@role-and-permission/lib/routes.paths";
import {
  getRoleDetail,
  postModulesPageable,
  postPermissionsPageable,
  putRolePermissions,
} from "@role-and-permission/shared/api/lily-rbac-api";
import type {
  RbacModuleDto,
  RbacPermissionDto,
  RoleDetailDto,
} from "@role-and-permission/shared/types/rp-api.types";

export function RoleModuleBrowsePage() {
  const { roleId: roleIdParam = "" } = useParams();
  const roleId = Number(roleIdParam);

  const [detail, setDetail] = useState<RoleDetailDto | null>(null);
  const [modules, setModules] = useState<RbacModuleDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeModuleId, setActiveModuleId] = useState<number | null>(null);
  /** Permissions per module (loaded in parallel for sidebar counts). */
  const [permissionsByModuleId, setPermissionsByModuleId] = useState<
    Record<number, RbacPermissionDto[]>
  >({});
  const [modulesPermsLoading, setModulesPermsLoading] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [saving, setSaving] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!Number.isFinite(roleId)) {
      setDetail(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const d = await getRoleDetail(roleId, 1, 200);
      setDetail(d);
      setSelected(new Set(d.permissionIds ?? []));
      const cookieOrgRaw = readOrganizationIdFromCookie();
      const cookieOrgId =
        cookieOrgRaw != null && cookieOrgRaw.trim() !== ""
          ? Number(cookieOrgRaw)
          : NaN;
      const organizationId =
        d.organizationId != null && d.organizationId > 0
          ? d.organizationId
          : Number.isFinite(cookieOrgId)
            ? cookieOrgId
            : null;

      let mods = (d.modules ?? []).filter((m) => m.associated !== false);
      if (organizationId != null) {
        const { data } = await postModulesPageable({
          pageNumber: 1,
          pageSize: 200,
          filter: { organizationId },
        });
        mods = data.filter((m) => m.associated === true);
      }
      setModules(mods);
      setActiveModuleId((cur) => {
        if (cur != null && mods.some((m) => m.id === cur)) return cur;
        return mods[0]?.id ?? null;
      });
    } catch (e) {
      showToast.error({
        title: "Could not load role",
        description: e instanceof Error ? e.message : "Unknown error",
      });
      setDetail(null);
      setModules([]);
    } finally {
      setLoading(false);
    }
  }, [roleId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const moduleIdsKey = useMemo(
    () =>
      modules
        .map((m) => m.id)
        .sort((a, b) => a - b)
        .join(","),
    [modules],
  );

  useEffect(() => {
    if (!Number.isFinite(roleId) || !moduleIdsKey) {
      setPermissionsByModuleId({});
      return;
    }
    const moduleIds = moduleIdsKey
      .split(",")
      .map((s) => Number(s))
      .filter((n) => Number.isFinite(n));
    if (moduleIds.length === 0) {
      setPermissionsByModuleId({});
      return;
    }
    let cancelled = false;
    setPermissionsByModuleId({});
    setModulesPermsLoading(true);
    void Promise.all(
      moduleIds.map((moduleId) =>
        postPermissionsPageable({
          pageNumber: 1,
          pageSize: 500,
          sortBy: "name",
          sortOrder: "ASC",
          roleId,
          filter: { moduleId },
        }).then((r) => ({ moduleId, data: r.data })),
      ),
    )
      .then((rows) => {
        if (cancelled) return;
        const next: Record<number, RbacPermissionDto[]> = {};
        for (const row of rows) {
          next[row.moduleId] = row.data;
        }
        setPermissionsByModuleId(next);
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          showToast.error({
            title: "Could not load permissions",
            description: e instanceof Error ? e.message : "Unknown error",
          });
          setPermissionsByModuleId({});
        }
      })
      .finally(() => {
        if (!cancelled) setModulesPermsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [roleId, moduleIdsKey]);

  const activeModule = useMemo(
    () => modules.find((m) => m.id === activeModuleId) ?? null,
    [modules, activeModuleId],
  );

  const permissions = useMemo(() => {
    if (activeModuleId == null) return [];
    return permissionsByModuleId[activeModuleId] ?? [];
  }, [activeModuleId, permissionsByModuleId]);

  const moduleRowSummary = useCallback(
    (moduleId: number) => {
      if (modulesPermsLoading && permissionsByModuleId[moduleId] === undefined) {
        return { label: "Loading…" as const };
      }
      const list = permissionsByModuleId[moduleId];
      const total = list?.length ?? 0;
      const granted = list
        ? list.filter((p) => selected.has(p.id)).length
        : 0;
      return { granted, total, label: `${granted}/${total} selected` as const };
    },
    [modulesPermsLoading, permissionsByModuleId, selected],
  );

  const allInViewSelected = useMemo(
    () =>
      permissions.length > 0 &&
      permissions.every((p) => selected.has(p.id)),
    [permissions, selected],
  );

  const onSelectAllInModule = useCallback(() => {
    setSelected((prev) => {
      const n = new Set(prev);
      for (const p of permissions) {
        n.add(p.id);
      }
      return n;
    });
  }, [permissions]);

  const onDeselectAllInModule = useCallback(() => {
    setSelected((prev) => {
      const n = new Set(prev);
      for (const p of permissions) {
        n.delete(p.id);
      }
      return n;
    });
  }, [permissions]);

  const onSave = async () => {
    if (!Number.isFinite(roleId)) return;
    setSaving(true);
    try {
      await putRolePermissions(roleId, [...selected]);
      showToast.success({ title: "Permissions saved" });
      await loadDetail();
    } catch (e) {
      showToast.error({
        title: "Save failed",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    } finally {
      setSaving(false);
    }
  };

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

  if (!loading && !detail) {
    return (
      <div className="space-y-4">
        <RbacPageHeader
          title="Role not found"
          description="This role could not be loaded from the API."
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

  if (loading || !detail) {
    return (
      <div className="space-y-4">
        <RbacPageHeader title="Loading…" description="Fetching role from Lily." />
      </div>
    );
  }

  if (!activeModule) {
    return (
      <div className="space-y-4">
        <RbacPageHeader
          title="No modules for this organization"
          description="Enable modules on the organization detail page (Module access), then return here to assign permissions."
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
          { label: detail.name },
        ]}
        title="Module & permissions"
        description="Pick a module, toggle permissions, then save."
      />

      <div
        className={cn(
          "flex min-h-0 w-full overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm",
          "h-[min(75vh,820px)] sm:min-h-[560px]",
        )}
      >
        <aside
          className={cn(
            "flex min-h-0 shrink-0 border-r flex-col border-b border-stone-200 bg-stone-100/80",
            "max-h-[min(42vh,400px)] sm:max-h-none",
            "sm:h-auto sm:min-h-0 sm:w-60 sm:max-w-[16rem] sm:shrink-0 sm:self-stretch sm:border-b-0 sm:border-r",
          )}
        >
          <div className="shrink-0 border-b border-stone-200/80 px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-stone-500">
            Modules
          </div>
          <nav
            className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto overscroll-y-contain p-2 sm:max-h-none"
            aria-label="Product modules"
          >
            {modules.map((d) => {
              const summary = moduleRowSummary(d.id);
              return (
                <button
                  type="button"
                  key={d.id}
                  onClick={() => setActiveModuleId(d.id)}
                  className={cn(
                    "w-full rounded-lg border px-3 py-2.5 text-left text-sm transition",
                    d.id === activeModuleId
                      ? "border-amber-500/80 bg-amber-50 text-amber-950 shadow-sm ring-1 ring-amber-300/50"
                      : "border-stone-200/80 bg-white text-stone-800 shadow-xs hover:border-stone-300 hover:bg-stone-50",
                  )}
                >
                  <div className="font-medium leading-snug">{d.name}</div>
                  <div className="mt-0.5 text-xs text-stone-500">
                    {summary.label === "Loading…"
                      ? summary.label
                      : `${summary.label} in view`}
                  </div>
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden overflow-y-auto overscroll-y-contain">
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-stone-200 bg-white px-4 py-3">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-stone-900">
                {activeModule.name}
              </h2>
              <p className="text-xs text-stone-500">
                {activeModule.description?.trim() || "—"}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                className="shrink-0"
                onClick={
                  allInViewSelected
                    ? onDeselectAllInModule
                    : onSelectAllInModule
                }
                disabled={
                  saving || modulesPermsLoading || permissions.length === 0
                }
                title={
                  allInViewSelected
                    ? "Remove every permission in this module from this role (not saved until you click Save)"
                    : "Grant every permission in this module to this role (not saved until you click Save)"
                }
              >
                {allInViewSelected ? "Deselect all" : "Select all"}
              </Button>
              <Button
                type="button"
                className="shrink-0"
                onClick={() => void onSave()}
                disabled={saving}
              >
                Save
              </Button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain p-4">
            {modulesPermsLoading && permissions.length === 0 ? (
              <p className="text-sm text-stone-500">Loading permissions…</p>
            ) : (
              <div className="grid auto-rows-min grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {permissions.map((p) => {
                  const id = `perm-${p.id}`;
                  const checked = selected.has(p.id);
                  return (
                    <div
                      key={p.id}
                      className="flex gap-3 rounded-lg border border-stone-200 bg-stone-50/60 p-3"
                    >
                      <Checkbox
                        id={id}
                        checked={checked}
                        onCheckedChange={(v) => {
                          setSelected((prev) => {
                            const n = new Set(prev);
                            if (v === true) n.add(p.id);
                            else n.delete(p.id);
                            return n;
                          });
                        }}
                      />
                      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
                        <div className="text-sm font-medium text-stone-900">
                          {p.name}
                        </div>
                        <div className="mt-0.5 text-xs text-stone-600">
                          {p.description?.trim() || "—"}
                        </div>
                      </label>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
