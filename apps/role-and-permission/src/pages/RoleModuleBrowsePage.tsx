import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button, Checkbox, cn, showToast } from "@repo/ui";
import { RbacPageHeader } from "@role-and-permission/components/RbacPageHeader";
import { useMockRoles } from "@role-and-permission/features/roles/MockRolesContext";
import { rbacPath } from "@role-and-permission/lib/routes.paths";
import { getMockGrantedCountForModule } from "@role-and-permission/shared/services/rbac-mock-permission-grants.service";
import { PERMISSION_DOMAINS } from "@role-and-permission/shared/data/permission-domains.data";

export function RoleModuleBrowsePage() {
  const { roleId = "" } = useParams();
  const {
    getRole,
    isPermissionGranted,
    setPermissionGranted,
    permissionEpoch,
  } = useMockRoles();
  const role = getRole(roleId);

  const [activeDomainId, setActiveDomainId] = useState<string>(
    PERMISSION_DOMAINS[0]?.id ?? "",
  );

  const activeDomain = useMemo(
    () => PERMISSION_DOMAINS.find((d) => d.id === activeDomainId),
    [activeDomainId],
  );

  const grantedInModule = useMemo(() => {
    if (!activeDomain) return 0;
    void permissionEpoch;
    return getMockGrantedCountForModule(roleId, activeDomain.id);
  }, [activeDomain, permissionEpoch, roleId]);

  if (!role) {
    return (
      <div className="space-y-4">
        <RbacPageHeader
          title="Role not found"
          description="This role id is not in the mock list."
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

  if (!activeDomain) {
    return null;
  }

  const onSave = () => {
    showToast.success({
      title: "Permissions saved (mock)",
      description: "Assignments are kept in memory until you reload the app.",
    });
  };

  return (
    <div className="space-y-4">
      <RbacPageHeader
        breadcrumbs={[
          { label: "Roles", to: rbacPath.roleList() },
          { label: role.name },
        ]}
        title="Module & permissions"
        description="Use the left sidebar to choose a product module. Permissions for that module (from permission-list.md) appear in the panel on the right. Save is mock only until the API is ready."
      />

      {/*
        Master–detail: vertical module list (sidebar) + scrollable content.
        No horizontal module strip: nav is always flex-col; sm+ is sidebar|content row.
      */}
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
            {PERMISSION_DOMAINS.map((d) => {
              const n = d.permissions.length;
              void permissionEpoch;
              const selectedCount = getMockGrantedCountForModule(roleId, d.id);
              return (
                <button
                  type="button"
                  key={d.id}
                  onClick={() => setActiveDomainId(d.id)}
                  className={cn(
                    "w-full rounded-lg border px-3 py-2.5 text-left text-sm transition",
                    d.id === activeDomainId
                      ? "border-amber-500/80 bg-amber-50 text-amber-950 shadow-sm ring-1 ring-amber-300/50"
                      : "border-stone-200/80 bg-white text-stone-800 shadow-xs hover:border-stone-300 hover:bg-stone-50",
                  )}
                >
                  <div className="font-medium leading-snug">{d.name}</div>
                  <div className="mt-0.5 text-xs text-stone-500">
                    {selectedCount}/{n} selected
                  </div>
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="flex min-h-0 max-h-screen overflow-y-auto overscroll-y-contain min-w-0 flex-1 flex-col overflow-hidden">
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-stone-200 bg-white px-4 py-3">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-stone-900">
                {activeDomain.name}
              </h2>
              <p className="text-xs text-stone-500">
                {grantedInModule} of {activeDomain.permissions.length}{" "}
                permissions selected
              </p>
            </div>
            <Button type="button" className="shrink-0" onClick={onSave}>
              Save
            </Button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain p-4">
            <div className="grid auto-rows-min grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {activeDomain.permissions.map((p) => {
                const id = `perm-${p.code}`;
                const checked = isPermissionGranted(
                  roleId,
                  activeDomain.id,
                  p.code,
                );
                return (
                  <div
                    key={p.code}
                    className="flex items-start gap-3 rounded-lg border border-stone-200 bg-stone-50/50 p-3 shadow-xs"
                  >
                    <Checkbox
                      id={id}
                      className="mt-0.5"
                      checked={checked}
                      onCheckedChange={(v) =>
                        setPermissionGranted(
                          roleId,
                          activeDomain.id,
                          p.code,
                          v === true,
                        )
                      }
                    />
                    <label
                      htmlFor={id}
                      className="min-w-0 flex-1 cursor-pointer select-none"
                    >
                      <div className="text-sm font-medium line-clamp-2 text-stone-900">
                        {p.name}
                      </div>
                      <div className="mt-0.5 line-clamp-3 break-words text-xs leading-snug text-stone-600">
                        {p.description}
                      </div>
                      {/* <div className="mt-0.5 line-clamp-2 break-words font-mono text-xs text-stone-500">
                        {p.key}
                      </div> */}
                    </label>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
