import { ChevronLeft, ChevronRight } from "lucide-react";
import { NavLink } from "react-router-dom";
import { cn } from "@repo/ui";
import { filterNavItemsForAllowedModules, useModuleAuthorization } from "@/modules";

export function Sidebar({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  const { allowedModules } = useModuleAuthorization();
  const { main: mainNav, lower: lowerNav } = filterNavItemsForAllowedModules(
    allowedModules,
  );

  return (
    <aside
      className={cn(
        "flex h-full flex-col border-r border-stone-700 bg-stone-900 text-stone-300 transition-[width] duration-200 ease-out",
        collapsed ? "w-[72px]" : "w-64",
      )}
    >
      <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-3">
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
            {!collapsed ? <span className="truncate">{item.label}</span> : null}
          </NavLink>
        ))}
        {lowerNav.length > 0 ? (
          <div className="my-3 border-t border-stone-700/80" role="separator" />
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
            {!collapsed ? <span className="truncate">{item.label}</span> : null}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-stone-800 p-2">
        <button
          type="button"
          onClick={onToggle}
          className="flex w-full items-center justify-center gap-2 rounded-md px-2 py-2 text-sm font-medium text-stone-400 hover:bg-stone-800 hover:text-stone-100"
          aria-expanded={!collapsed}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <ChevronRight className="size-5" aria-hidden />
          ) : (
            <>
              <ChevronLeft className="size-5" aria-hidden />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
