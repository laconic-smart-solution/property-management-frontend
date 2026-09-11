import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { cn, ErrorBoundary } from "@repo/ui";
import { AdminFooter } from "@/components/shell/AdminFooter";
import { HistoryNavigationFab } from "@/components/shell/HistoryNavigationFab";
import { Sidebar } from "@/components/shell/Sidebar";
import { TopBar } from "@/components/shell/TopBar";
import { DashboardInvoiceDrillDownProvider } from "@/pages/billing/DashboardInvoiceDrillDownProvider";

export function AdminLayout() {
  const [collapsed, setCollapsed] = useState(true);
  const location = useLocation();
  // The dashboard builder's canvas fills the full shell width — the
  // icon-rail sidebar (even collapsed) eats into that, so it's hidden
  // entirely on this route instead of just collapsed.
  const isDashboardRoute = location.pathname.startsWith("/dashboard");

  return (
    <DashboardInvoiceDrillDownProvider>
      <div className="flex h-dvh min-h-0 flex-col overflow-hidden bg-background">
        <TopBar
          onSidebarToggle={() => setCollapsed((c) => !c)}
          sidebarCollapsed={collapsed}
          hideSidebarToggle={isDashboardRoute}
        />
        <div className="flex min-h-0 flex-1">
          {isDashboardRoute ? null : (
            <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
          )}
          <main className="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-y-contain">
            <div className={cn("w-full flex-1", isDashboardRoute ? "p-4" : "p-6")}>
              <ErrorBoundary>
                <Outlet />
              </ErrorBoundary>
            </div>
            {isDashboardRoute ? null : <AdminFooter />}
          </main>
        </div>
        <HistoryNavigationFab />
      </div>
    </DashboardInvoiceDrillDownProvider>
  );
}
