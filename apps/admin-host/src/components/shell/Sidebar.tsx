import { useEffect, useMemo } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { PanelLeft, PanelLeftClose, X } from "lucide-react";
import { cn } from "@repo/ui";
import { readSessionFromCookies } from "@repo/auth-shared";
import { useModuleAuthorization } from "@/modules";
import { buildSidebarDomainSections } from "@/modules/sidebar-nav-structure";
import { SidebarOrganizationSwitcher } from "@/components/shell/SidebarOrganizationSwitcher";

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

      {/* 6 Operational Domain sections */}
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
        <div className="space-y-4">
          {sections.map((section, sectionIdx) => (
            <div key={section.id}>
              {!collapsed || isMobileDrawer ? (
                <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-sidebar-muted/80">
                  {section.label}
                </p>
              ) : sectionIdx > 0 ? (
                <div
                  className="mx-auto my-2 h-px w-7 bg-sidebar-border"
                  role="separator"
                />
              ) : null}

              <ul className="space-y-0.5" role="list">
                {section.items.map((item) => {
                  const isExact = item.to === "/home";
                  const showLabel = !collapsed || isMobileDrawer;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={isExact}
                        onClick={onNavigate}
                        title={!showLabel ? item.label : undefined}
                        className={({ isActive }) =>
                          cn(
                            "group flex items-center gap-2.5 rounded-md border-l-2 py-2 text-[13.5px] font-medium transition-colors duration-150",
                            showLabel ? "px-2.5" : "justify-center px-0",
                            isActive
                              ? "border-sidebar-brass bg-sidebar-accent text-white shadow-2xs"
                              : "border-transparent text-sidebar-muted hover:bg-sidebar-surface hover:text-sidebar-foreground",
                          )
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <item.icon
                              className={cn(
                                "size-[18px] shrink-0 transition-colors",
                                isActive
                                  ? "text-sidebar-primary"
                                  : "text-sidebar-muted group-hover:text-sidebar-foreground",
                              )}
                              aria-hidden
                            />
                            {showLabel ? (
                              <span className="min-w-0 flex-1 truncate leading-snug">
                                {item.label}
                              </span>
                            ) : null}
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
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
