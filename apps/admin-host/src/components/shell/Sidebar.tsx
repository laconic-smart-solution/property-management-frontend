import { useMemo } from "react";
import { cn } from "@repo/ui";
import { readSessionFromCookies } from "@repo/auth-shared";
import { ModuleId, useModuleAuthorization } from "@/modules";
import { buildSidebarNavEntries } from "@/modules/sidebar-nav-structure";
import { OrganizationSidebarSection } from "@/components/shell/OrganizationSidebarSection";
import { SidebarNavEntryRow } from "@/components/shell/SidebarNavEntry";

export function Sidebar({ collapsed }: { collapsed: boolean }) {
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
          "flex shrink-0 items-center gap-2 border-b border-stone-800 px-3 py-3",
          collapsed ? "justify-center px-2" : "min-w-0",
        )}
        title={collapsed ? "Ai PMS" : undefined}
      >
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground shadow-sm">
          P
        </div>
        {!collapsed ? (
          <span className="min-w-0 truncate font-semibold tracking-tight text-stone-100">
            Ai PMS
          </span>
        ) : null}
      </div>

      <OrganizationSidebarSection collapsed={collapsed} />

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
            <div
              className="my-3 border-t border-stone-700/80"
              role="separator"
            />
          ) : null}
          {lowerNav.map((entry) => (
            <SidebarNavEntryRow
              key={entry.kind === "group" ? entry.id : entry.item.to}
              entry={entry}
              collapsed={collapsed}
            />
          ))}
      </nav>
    </aside>
  );
}
