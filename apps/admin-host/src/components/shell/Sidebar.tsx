import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { ChevronDown, PanelLeft, PanelLeftClose, X } from "lucide-react";
import { cn } from "@repo/ui";
import { readSessionFromCookies } from "@repo/auth-shared";
import { useModuleAuthorization, type ModuleNavItem } from "@/modules";
import {
  buildSidebarDomainSections,
  type SidebarDomainSection,
} from "@/modules/sidebar-nav-structure";
import { SidebarOrganizationSwitcher } from "@/components/shell/SidebarOrganizationSwitcher";

const CLOSED_SECTIONS_KEY = "admin-sidebar-closed-sections";

function readClosedSections(): Set<string> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(CLOSED_SECTIONS_KEY) ?? "[]");
    return new Set(Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : []);
  } catch {
    return new Set();
  }
}

function saveClosedSections(ids: ReadonlySet<string>) {
  try {
    localStorage.setItem(CLOSED_SECTIONS_KEY, JSON.stringify([...ids]));
  } catch {
    // Storage unavailable: the choice just lasts until reload.
  }
}

function isPathActive(pathname: string, to: string): boolean {
  return pathname === to || pathname.startsWith(`${to}/`);
}

const ROW_CLASS =
  "group flex w-full items-center gap-3 rounded-xl py-2 text-[13.5px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sidebar-primary";
const ROW_IDLE_CLASS =
  "text-sidebar-muted hover:bg-sidebar-surface hover:text-sidebar-foreground";
const ICON_IDLE_CLASS = "text-sidebar-muted group-hover:text-sidebar-foreground";

function SidebarLink({
  item,
  iconOnly = false,
  onNavigate,
}: {
  item: ModuleNavItem;
  iconOnly?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <NavLink
      to={item.to}
      end={item.to === "/home"}
      onClick={onNavigate}
      title={iconOnly ? item.label : undefined}
      aria-label={iconOnly ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          ROW_CLASS,
          iconOnly ? "justify-center px-0" : "px-2.5",
          isActive ? "bg-sidebar-accent text-white" : ROW_IDLE_CLASS,
        )
      }
    >
      {({ isActive }) => (
        <>
          <item.icon
            className={cn(
              "size-[18px] shrink-0 transition-colors",
              isActive ? "text-sidebar-primary" : ICON_IDLE_CLASS,
            )}
            aria-hidden
          />
          {!iconOnly ? (
            <span className="min-w-0 flex-1 truncate leading-snug">{item.label}</span>
          ) : null}
        </>
      )}
    </NavLink>
  );
}

function SidebarTreeGroup({
  section,
  open,
  active,
  onToggle,
  onNavigate,
}: {
  section: SidebarDomainSection;
  open: boolean;
  active: boolean;
  onToggle: () => void;
  onNavigate?: () => void;
}) {
  const listId = useId();
  // With the group closed its active child is hidden, so the parent row shows where you are.
  const showsActive = active && !open;

  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={listId}
        className={cn(
          ROW_CLASS,
          "px-2.5 text-left",
          showsActive ? "bg-sidebar-accent text-white" : ROW_IDLE_CLASS,
        )}
      >
        <section.icon
          className={cn(
            "size-[18px] shrink-0 transition-colors",
            showsActive ? "text-sidebar-primary" : ICON_IDLE_CLASS,
          )}
          aria-hidden
        />
        <span className="min-w-0 flex-1 truncate leading-snug">{section.label}</span>
        <ChevronDown
          className={cn("size-3.5 shrink-0 transition-transform duration-200", !open && "-rotate-90")}
          aria-hidden
        />
      </button>
      <ul id={listId} hidden={!open} className="mt-1 space-y-1 pl-4" role="list">
        {section.items.map((item) => (
          <li key={item.to}>
            <SidebarLink item={item} onNavigate={onNavigate} />
          </li>
        ))}
      </ul>
    </li>
  );
}

function SidebarContent({
  collapsed,
  onToggle,
  onNavigate,
  isMobileDrawer = false,
}: {
  collapsed: boolean;
  onToggle: () => void;
  onNavigate?: () => void;
  isMobileDrawer?: boolean;
}) {
  const { allowedModules } = useModuleAuthorization();
  const session = useMemo(() => readSessionFromCookies(), []);
  const isPlatformAdmin = session?.user?.role === "admin";

  const sections = useMemo(
    () => buildSidebarDomainSections(allowedModules, { isPlatformAdmin }),
    [allowedModules, isPlatformAdmin],
  );

  const { pathname } = useLocation();
  const showLabels = !collapsed || isMobileDrawer;
  const [closedIds, setClosedIds] = useState(readClosedSections);
  const activeSectionId = sections.find((section) =>
    section.items.some((item) => isPathActive(pathname, item.to)),
  )?.id;

  const toggleSection = useCallback((id: string) => {
    setClosedIds((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);

  useEffect(() => saveClosedSections(closedIds), [closedIds]);

  // Entering a section (search, link, breadcrumb) opens it; it can still be closed afterwards.
  useEffect(() => {
    if (!activeSectionId) return;
    setClosedIds((prev) => {
      if (!prev.has(activeSectionId)) return prev;
      const next = new Set(prev);
      next.delete(activeSectionId);
      return next;
    });
  }, [activeSectionId]);

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      {/* Workspace switcher header */}
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-sidebar-border px-2.5",
          collapsed && !isMobileDrawer ? "justify-center" : "gap-2",
        )}
      >
        <div className={cn("min-w-0", collapsed && !isMobileDrawer ? "" : "flex-1")}>
          <SidebarOrganizationSwitcher collapsed={collapsed && !isMobileDrawer} />
        </div>
        {isMobileDrawer ? (
          <button
            type="button"
            onClick={onNavigate}
            className="flex size-8 shrink-0 items-center justify-center rounded-md text-sidebar-muted hover:bg-sidebar-surface hover:text-white"
            aria-label="Close navigation menu"
          >
            <X className="size-4" aria-hidden />
          </button>
        ) : null}
      </div>

      {/* Operational domains as a collapsible tree */}
      <nav
        className={cn(
          "min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain px-2.5 py-3",
          "[scrollbar-gutter:stable]",
          "[scrollbar-width:thin]",
          "[scrollbar-color:rgba(143,165,160,0.3)_transparent]",
          "[&::-webkit-scrollbar]:w-1.5",
          "[&::-webkit-scrollbar-track]:bg-transparent",
          "[&::-webkit-scrollbar-thumb]:rounded-full",
          "[&::-webkit-scrollbar-thumb]:bg-sidebar-border",
          "hover:[&::-webkit-scrollbar-thumb]:bg-sidebar-muted/50",
        )}
        aria-label="Main navigation"
      >
        {showLabels ? (
          <ul className="space-y-1" role="list">
            {sections.map((section) =>
              section.items.length === 1 ? (
                <li key={section.id}>
                  <SidebarLink item={section.items[0]!} onNavigate={onNavigate} />
                </li>
              ) : (
                <SidebarTreeGroup
                  key={section.id}
                  section={section}
                  open={!closedIds.has(section.id)}
                  active={section.id === activeSectionId}
                  onToggle={() => toggleSection(section.id)}
                  onNavigate={onNavigate}
                />
              ),
            )}
          </ul>
        ) : (
          sections.map((section, sectionIdx) => (
            <div key={section.id}>
              {sectionIdx > 0 ? (
                <div className="mx-auto my-2 h-px w-7 bg-sidebar-border" role="separator" />
              ) : null}
              <ul className="space-y-1" role="list">
                {section.items.map((item) => (
                  <li key={item.to}>
                    <SidebarLink item={item} iconOnly onNavigate={onNavigate} />
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </nav>

      {/* Desktop collapse toggle footer */}
      {!isMobileDrawer ? (
        <div className="shrink-0 border-t border-sidebar-border p-2">
          <button
            type="button"
            onClick={onToggle}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-sidebar-muted transition-colors hover:bg-sidebar-surface hover:text-sidebar-foreground",
              collapsed && "justify-center px-0",
            )}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeft className="size-4 shrink-0" aria-hidden />
            ) : (
              <>
                <PanelLeftClose className="size-4 shrink-0" aria-hidden />
                <span>Collapse sidebar</span>
              </>
            )}
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function Sidebar({
  collapsed,
  onToggle,
  mobileOpen,
  onMobileClose,
}: {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}) {
  const { pathname } = useLocation();

  useEffect(() => {
    onMobileClose();
  }, [pathname, onMobileClose]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onMobileClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, onMobileClose]);

  return (
    <>
      {/* Desktop persistent left rail */}
      <aside
        id="admin-app-sidebar"
        className={cn(
          "hidden h-full shrink-0 border-r border-sidebar-border transition-[width] duration-200 ease-out lg:flex lg:flex-col",
          collapsed ? "w-[68px]" : "w-64",
        )}
      >
        <SidebarContent collapsed={collapsed} onToggle={onToggle} />
      </aside>

      {/* Mobile / tablet slide-over drawer */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
            onClick={onMobileClose}
            aria-hidden
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-sidebar-border shadow-2xl">
            <SidebarContent
              collapsed={false}
              onToggle={onToggle}
              onNavigate={onMobileClose}
              isMobileDrawer
            />
          </aside>
        </div>
      ) : null}
    </>
  );
}
