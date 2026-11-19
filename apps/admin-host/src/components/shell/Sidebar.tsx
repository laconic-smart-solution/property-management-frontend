import { useMemo } from "react";
import { NavLink } from "react-router-dom";
import { PanelLeft, PanelLeftClose, Settings } from "lucide-react";
import { cn } from "@repo/ui";
import { readSessionFromCookies } from "@repo/auth-shared";
import { ModuleId, useModuleAuthorization } from "@/modules";
import { buildSidebarNavEntries } from "@/modules/sidebar-nav-structure";
import { SidebarNavEntryRow } from "@/components/shell/SidebarNavEntry";
import { SidebarOrganizationSwitcher } from "@/components/shell/SidebarOrganizationSwitcher";

export function Sidebar({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  const { allowedModules } = useModuleAuthorization();

  const session = useMemo(() => readSessionFromCookies(), []);
  const isAdmin = session?.user?.role === "admin";

  const { main: mainNav, lower: lowerNav } = useMemo(() => {
    const built = buildSidebarNavEntries(allowedModules);
    if (isAdmin) return built;

    return {
      main: built.main.filter(
        (entry) =>
          entry.kind === "group" ||
          entry.item.moduleId !== ModuleId.Organizations,
      ),
      lower: built.lower.filter(
        (entry) =>
          entry.kind === "group" ||
          entry.item.moduleId !== ModuleId.Organizations,
      ),
    };
  }, [allowedModules, isAdmin]);

  return (
    <aside
      id="admin-app-sidebar"
      className={cn(
        "flex h-full shrink-0 flex-col border-r border-stone-700 bg-stone-900 text-stone-300 transition-[width] duration-200 ease-out",
        collapsed ? "w-[72px]" : "w-[19rem] sm:w-80",
      )}
    >
      <div
        className={cn(
          "flex shrink-0 items-center border-b border-stone-800 px-2 py-2.5",
          collapsed ? "justify-center" : "min-w-0",
        )}
      >
        <SidebarOrganizationSwitcher collapsed={collapsed} />
      </div>

      <nav
        className={cn(
          "sidebar-nav-scroll min-h-0 flex-1 space-y-1 overflow-x-hidden overflow-y-auto overscroll-y-contain px-2.5 py-2",
          "[scrollbar-gutter:stable]",
          "[scrollbar-width:thin]",
          "[scrollbar-color:rgb(68_64_60)_transparent]",
          "[&::-webkit-scrollbar]:w-1.5",
          "[&::-webkit-scrollbar-track]:bg-transparent",
          "[&::-webkit-scrollbar-thumb]:rounded-full",
          "[&::-webkit-scrollbar-thumb]:bg-stone-600/80",
          "hover:[&::-webkit-scrollbar-thumb]:bg-stone-500/90",
        )}
        aria-label="Main navigation"
      >
        {mainNav.map((entry) => (
          <SidebarNavEntryRow
            key={entry.kind === "group" ? entry.id : entry.item.to}
            entry={entry}
            collapsed={collapsed}
          />
        ))}
        {lowerNav.length > 0 ? (
          <div className="my-3 border-t border-stone-700/80" role="separator" />
        ) : null}
        {lowerNav.map((entry) => (
          <SidebarNavEntryRow
            key={entry.kind === "group" ? entry.id : entry.item.to}
            entry={entry}
            collapsed={collapsed}
          />
        ))}
        <div className="my-3 border-t border-stone-700/80" role="separator" />
        <NavLink
          to="/organization-settings"
          title={collapsed ? "Organization settings" : undefined}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 rounded-md px-2.5 py-2 text-sm font-medium transition-colors duration-200",
              collapsed && "justify-center px-0",
              isActive
                ? "border-l-2 border-primary bg-primary/12 text-primary"
                : "border-l-2 border-transparent text-stone-400 hover:bg-stone-800 hover:text-stone-100",
            )
          }
        >
          <Settings className="size-5 shrink-0" aria-hidden />
          {!collapsed ? (
            <span className="min-w-0 flex-1 leading-snug">Organization settings</span>
          ) : null}
        </NavLink>
      </nav>

      <div className="shrink-0 border-t border-stone-800 p-2">
        <button
          type="button"
          onClick={onToggle}
          className={cn(
            "flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-sm font-medium text-stone-400 transition-colors hover:bg-stone-800 hover:text-stone-100",
            collapsed && "justify-center px-0",
          )}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <PanelLeft className="size-5 shrink-0" aria-hidden />
          ) : (
            <>
              <PanelLeftClose className="size-5 shrink-0" aria-hidden />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
