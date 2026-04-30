import { ChevronLeft, ChevronRight, LogOut } from "lucide-react";
import { useMemo } from "react";
import { NavLink } from "react-router-dom";
import { cn, ScrollArea } from "@repo/ui";
import { readSessionFromCookies, readOrganizationIdFromCookie } from "@repo/auth-shared";
import {
  filterNavItemsForAllowedModules,
  gateNavItemsByOrganizationAccess,
  ModuleId,
  useModuleAuthorization,
} from "@/modules";
import { signOutAndRedirect } from "@/lib/auth-actions";
import { OrganizationSidebarSection } from "@/components/shell/OrganizationSidebarSection";
import { useAvailableModules } from "@/hooks";

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "—";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

export function Sidebar({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  const { allowedModules } = useModuleAuthorization();
  const authNav = useMemo(
    () => filterNavItemsForAllowedModules(allowedModules),
    [allowedModules],
  );

  const orgIdRaw = readOrganizationIdFromCookie();
  const organizationId =
    orgIdRaw && /^\d+$/.test(orgIdRaw) ? Number(orgIdRaw) : null;

  const orgModules = useAvailableModules(organizationId);

  const session = useMemo(() => readSessionFromCookies(), []);

  /** Organization management (`/organizations`) is admin-only; other roles keep org switcher only. */
  const stripOrganizationsNav = session?.user?.role !== "admin";

  /** Apply org catalog gate only once loaded (no org cookie → auth only; load/error → auth only). */
  const { main: mainNav, lower: lowerNav } = useMemo(() => {
    const orgReady =
      organizationId != null &&
      !orgModules.isLoading &&
      !orgModules.isFetching &&
      !orgModules.isError;
    const orgGate = orgReady ? orgModules.sidebarNavItems : null;
    const gated = gateNavItemsByOrganizationAccess(authNav, orgGate);
    if (!stripOrganizationsNav) return gated;
    return {
      main: gated.main.filter((i) => i.moduleId !== ModuleId.Organizations),
      lower: gated.lower.filter((i) => i.moduleId !== ModuleId.Organizations),
    };
  }, [
    authNav,
    organizationId,
    orgModules.isLoading,
    orgModules.isFetching,
    orgModules.isError,
    orgModules.sidebarNavItems,
    stripOrganizationsNav,
  ]);

  const user = session?.user;
  const displayName = user?.name?.trim() || "Admin";
  const displayEmail = user?.email?.trim() || "";
  const avatarSrc = user?.avatarUrl || user?.profilePictureUrl || undefined;
  const profileTitle = [displayName, displayEmail].filter(Boolean).join(" · ");

  return (
    <aside
      className={cn(
        "flex h-full shrink-0 flex-col border-r border-stone-700 bg-stone-900 text-stone-300 transition-[width] duration-200 ease-out",
        collapsed ? "w-[72px]" : "w-64",
      )}
    >
      <div
        className={cn(
          "relative border-b border-stone-800 px-2 py-3",
          collapsed && "flex justify-center",
        )}
        title={collapsed ? profileTitle : undefined}
      >
        <div
          className={cn(
            "flex items-center gap-3 rounded-md px-2 py-2",
            collapsed ? "justify-center px-0 py-1" : "pr-9",
          )}
        >
          {avatarSrc ? (
            <img
              src={avatarSrc}
              alt=""
              className="size-10 shrink-0 rounded-full object-cover ring-2 ring-stone-700"
            />
          ) : (
            <span
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-stone-700 text-xs font-semibold text-stone-100"
              aria-hidden
            >
              {initialsFromName(displayName)}
            </span>
          )}
          {!collapsed ? (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-stone-100">
                {displayName}
              </p>
              {displayEmail ? (
                <p className="truncate text-xs text-stone-500">
                  {displayEmail}
                </p>
              ) : user?.role ? (
                <p className="truncate text-xs text-stone-500 capitalize">
                  {user.role}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        <button
          type="button"
          onClick={onToggle}
          className={cn(
            "absolute right-0 top-1/2 z-20 flex size-7 -translate-y-1/2 translate-x-1/2 items-center justify-center rounded-full  bg-stone-800 text-stone-200 shadow-md transition-colors",
            "hover:border-primary/50 hover:bg-stone-700 hover:text-primary",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-stone-900",
          )}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <ChevronRight className="size-3.5" aria-hidden />
          ) : (
            <ChevronLeft className="size-3.5" aria-hidden />
          )}
        </button>
      </div>

      <OrganizationSidebarSection collapsed={collapsed} />

      <ScrollArea className="min-h-0 flex-1">
        <nav className="space-y-1 px-2 py-3">
          {mainNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-md px-2 py-3 text-sm font-medium transition-colors duration-200",
                  isActive
                    ? "border-l-2 border-primary bg-primary/12 text-primary"
                    : "border-l-2 border-transparent text-stone-400 hover:bg-stone-800 hover:text-stone-100",
                )
              }
            >
              <item.icon className="size-5 shrink-0" aria-hidden />
              {!collapsed ? (
                <span className="truncate">{item.label}</span>
              ) : null}
            </NavLink>
          ))}
          {lowerNav.length > 0 ? (
            <div
              className="my-3 border-t border-stone-700/80"
              role="separator"
            />
          ) : null}
          {lowerNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-md px-2 py-3 text-sm font-medium transition-colors duration-200",
                  isActive
                    ? "border-l-2 border-primary bg-primary/12 text-primary"
                    : "border-l-2 border-transparent text-stone-400 hover:bg-stone-800 hover:text-stone-100",
                )
              }
            >
              <item.icon className="size-5 shrink-0" aria-hidden />
              {!collapsed ? (
                <span className="truncate">{item.label}</span>
              ) : null}
            </NavLink>
          ))}
        </nav>
      </ScrollArea>

      <div className="border-t border-stone-800 p-2">
        <button
          type="button"
          onClick={() => signOutAndRedirect()}
          className="flex w-full items-center justify-center gap-2 rounded-md px-2 py-3 text-sm font-medium text-stone-400 hover:bg-stone-800 hover:text-red-300"
          title={collapsed ? "Log out" : undefined}
        >
          <LogOut className="size-5 shrink-0" aria-hidden />
          {!collapsed ? <span>Log out</span> : null}
        </button>
      </div>
    </aside>
  );
}
