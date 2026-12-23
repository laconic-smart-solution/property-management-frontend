import { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { cn, ErrorBoundary } from "@repo/ui";
import { Sidebar } from "@/components/shell/Sidebar";
import { TopBar } from "@/components/shell/TopBar";
import { WorkspaceInvoiceDrillDownProvider } from "@/pages/billing/WorkspaceInvoiceDrillDownProvider";

const SIDEBAR_COLLAPSED_STORAGE_KEY = "admin_sidebar_collapsed_v1";

function readInitialSidebarCollapsed(): boolean {
  try {
    const raw = localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY);
    if (raw === "true") return true;
    if (raw === "false") return false;
  } catch {
    /* ignore */
  }
  return false;
}

export function AdminLayout() {
  const [collapsed, setCollapsed] = useState<boolean>(readInitialSidebarCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  // The dashboard *builder*'s canvas fills the full shell width — hide the
  // sidebar entirely on this one route.
  const isWorkspaceBuilderRoute = location.pathname.startsWith("/workspace/builder");

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(collapsed));
    } catch {
      /* ignore */
    }
  }, [collapsed]);

  const toggleDesktopSidebar = useCallback(() => {
    setCollapsed((c) => !c);
  }, []);

  const toggleMobileDrawer = useCallback(() => {
    setMobileOpen((o) => !o);
  }, []);

  const closeMobileDrawer = useCallback(() => {
    setMobileOpen(false);
  }, []);

  return (
    <WorkspaceInvoiceDrillDownProvider>
      <div className="flex h-dvh min-h-0 overflow-hidden bg-background text-foreground">
        {isWorkspaceBuilderRoute ? null : (
          <Sidebar
            collapsed={collapsed}
            onToggle={toggleDesktopSidebar}
            mobileOpen={mobileOpen}
            onMobileClose={closeMobileDrawer}
          />
        )}

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <TopBar
            onDesktopSidebarToggle={toggleDesktopSidebar}
            onMobileDrawerToggle={toggleMobileDrawer}
            sidebarCollapsed={collapsed}
            hideSidebarToggle={isWorkspaceBuilderRoute}
          />

          <main className="admin-scroll-surface flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-y-contain">
            <div
              className={cn(
                "flex min-h-0 w-full flex-1 flex-col",
                isWorkspaceBuilderRoute ? "p-4" : "px-4 py-5 sm:px-6",
              )}
            >
              <ErrorBoundary>
                <Outlet />
              </ErrorBoundary>
            </div>
          </main>
        </div>
      </div>
    </WorkspaceInvoiceDrillDownProvider>
  );
}
