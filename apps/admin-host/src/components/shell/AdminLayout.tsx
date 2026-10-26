import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { cn, ErrorBoundary } from "@repo/ui";
import { HistoryNavigationFab } from "@/components/shell/HistoryNavigationFab";
import { Sidebar } from "@/components/shell/Sidebar";
import { TopBar } from "@/components/shell/TopBar";
import { WorkspaceInvoiceDrillDownProvider } from "@/pages/billing/WorkspaceInvoiceDrillDownProvider";

export function AdminLayout() {
  const [collapsed, setCollapsed] = useState(true);
  const location = useLocation();
  // The dashboard *builder*'s canvas fills the full shell width — the
  // icon-rail sidebar (even collapsed) eats into that, so it's hidden
  // entirely on this one route instead of just collapsed. Every other
  // dashboard tab (Overview/Inventory/People) keeps the normal sidebar —
  // this must stay scoped to "/workspace/builder", not "/dashboard".
  const isWorkspaceBuilderRoute = location.pathname.startsWith("/workspace/builder");

  return (
    <WorkspaceInvoiceDrillDownProvider>
      <div className="flex h-dvh min-h-0 flex-col overflow-hidden bg-background">
        <TopBar
          onSidebarToggle={() => setCollapsed((c) => !c)}
          sidebarCollapsed={collapsed}
          hideSidebarToggle={isWorkspaceBuilderRoute}
        />
        <div className="flex min-h-0 flex-1">
          {isWorkspaceBuilderRoute ? null : (
            <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
          )}
          <main className="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-y-contain">
            <div className={cn("shrink-0 px-6 pt-3 pb-0", isWorkspaceBuilderRoute && "px-4 pt-2")}>
              <HistoryNavigationFab />
            </div>
            <div className={cn("w-full flex-1 min-h-0 flex flex-col", isWorkspaceBuilderRoute ? "p-4" : "px-6 pb-6 pt-2")}>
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
