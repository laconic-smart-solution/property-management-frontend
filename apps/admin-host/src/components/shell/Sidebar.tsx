import { useMemo } from "react";
import { NavLink } from "react-router-dom";
import { cn, ScrollArea } from "@repo/ui";
import { readSessionFromCookies } from "@repo/auth-shared";
import {
  filterNavItemsForAllowedModules,
  ModuleId,
  useModuleAuthorization,
} from "@/modules";
import { OrganizationSidebarSection } from "@/components/shell/OrganizationSidebarSection";

export function Sidebar({ collapsed }: { collapsed: boolean }) {
  const { allowedModules } = useModuleAuthorization();
  const authNav = useMemo(
    () => filterNavItemsForAllowedModules(allowedModules),
    [allowedModules],
  );

  const session = useMemo(() => readSessionFromCookies(), []);
  const isAdmin = session?.user?.role === "admin";

  const { main: mainNav, lower: lowerNav } = useMemo(() => {
    if (isAdmin) return authNav;

    return {
      main: authNav.main.filter((i) => i.moduleId !== ModuleId.Organizations),
      lower: authNav.lower.filter((i) => i.moduleId !== ModuleId.Organizations),
    };
  }, [isAdmin, authNav]);

  return (
    <aside
      id="admin-app-sidebar"
      className={cn(
        "flex h-full shrink-0 flex-col border-r border-stone-700 bg-stone-900 text-stone-300 transition-[width] duration-200 ease-out",
        collapsed ? "w-[72px]" : "w-64",
      )}
    >
      <div
        className={cn(
          "flex shrink-0 items-center gap-2 border-b border-stone-800 px-3 py-3",
          collapsed ? "justify-center px-2" : "min-w-0",
        )}
        title={collapsed ? "PropManager" : undefined}
      >
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground shadow-sm">
          P
        </div>
        {!collapsed ? (
          <span className="min-w-0 truncate font-semibold tracking-tight text-stone-100">
            PropManager
          </span>
        ) : null}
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
    </aside>
  );
}
