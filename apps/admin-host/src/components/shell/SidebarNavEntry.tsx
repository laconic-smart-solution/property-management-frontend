import { useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@repo/ui";
import type { ModuleNavItem } from "@/modules";
import type { SidebarNavEntry as SidebarNavEntryType } from "@/modules/sidebar-nav-structure";

const navLinkClass = (isActive: boolean) =>
  cn(
    "flex items-center gap-3 rounded-md px-2.5 py-2 text-sm font-medium transition-colors duration-200",
    isActive
      ? "border-l-2 border-primary bg-primary/12 text-primary"
      : "border-l-2 border-transparent text-stone-400 hover:bg-stone-800 hover:text-stone-100",
  );

const childNavLinkClass = (isActive: boolean) =>
  cn(
    "flex items-center gap-2 rounded-md py-1.5 pl-2 pr-2 text-[13px] font-medium transition-colors duration-200",
    isActive
      ? "border-l-2 border-primary bg-primary/12 text-primary"
      : "border-l-2 border-transparent text-stone-400 hover:bg-stone-800 hover:text-stone-100",
  );

function isPathActive(pathname: string, to: string): boolean {
  if (to === "/") return pathname === "/";
  return pathname === to || pathname.startsWith(`${to}/`);
}

function SidebarNavLinkRow({
  item,
  collapsed,
  nested = false,
}: {
  item: ModuleNavItem;
  collapsed: boolean;
  nested?: boolean;
}) {
  return (
    <NavLink
      to={item.to}
      end={item.to === "/"}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        nested ? childNavLinkClass(isActive) : navLinkClass(isActive)
      }
    >
      <item.icon className={cn("shrink-0", nested ? "size-4" : "size-5")} aria-hidden />
      {!collapsed ? (
        <span className="min-w-0 flex-1 leading-snug">{item.label}</span>
      ) : null}
    </NavLink>
  );
}

function SidebarNavGroupBlock({
  group,
  collapsed,
}: {
  group: Extract<SidebarNavEntryType, { kind: "group" }>;
  collapsed: boolean;
}) {
  const { pathname } = useLocation();
  const childActive = useMemo(
    () => group.items.some((item) => isPathActive(pathname, item.to)),
    [group.items, pathname],
  );
  const [open, setOpen] = useState(childActive);

  useEffect(() => {
    if (childActive) setOpen(true);
  }, [childActive]);

  if (collapsed) {
    return (
      <>
        {group.items.map((item) => (
          <SidebarNavLinkRow key={item.to} item={item} collapsed />
        ))}
      </>
    );
  }

  return (
    <div className="space-y-0.5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={cn(
          "flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left text-sm font-medium transition-colors duration-200",
          childActive
            ? "border-l-2 border-primary bg-primary/12 text-primary"
            : "border-l-2 border-transparent text-stone-400 hover:bg-stone-800 hover:text-stone-100",
        )}
      >
        <group.icon className="size-5 shrink-0" aria-hidden />
        <span className="min-w-0 flex-1 leading-snug">{group.label}</span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-stone-500 transition-transform duration-200",
            open && "rotate-180",
          )}
          aria-hidden
        />
      </button>
      {open ? (
        <div className="ml-2.5 space-y-0.5 border-l border-stone-700/80 pl-2">
          {group.items.map((item) => (
            <SidebarNavLinkRow key={item.to} item={item} collapsed={false} nested />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function SidebarNavEntryRow({
  entry,
  collapsed,
}: {
  entry: SidebarNavEntryType;
  collapsed: boolean;
}) {
  if (entry.kind === "group") {
    return <SidebarNavGroupBlock group={entry} collapsed={collapsed} />;
  }
  return <SidebarNavLinkRow item={entry.item} collapsed={collapsed} />;
}
