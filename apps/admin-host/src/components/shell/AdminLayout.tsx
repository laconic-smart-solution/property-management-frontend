import { Outlet } from "react-router-dom";
import { ErrorBoundary } from "@repo/ui";
import { AdminFooter } from "@/components/shell/AdminFooter";
import { HistoryNavigationFab } from "@/components/shell/HistoryNavigationFab";
import { TopBar } from "@/components/shell/TopBar";
import { DashboardInvoiceDrillDownProvider } from "@/pages/billing/DashboardInvoiceDrillDownProvider";

export function AdminLayout() {
  return (
    <DashboardInvoiceDrillDownProvider>
      <div className="flex h-dvh min-h-0 flex-col overflow-hidden bg-background">
        <TopBar />
        <main className="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-y-contain">
          <div className="w-full flex-1 p-6">
            <ErrorBoundary>
              <Outlet />
            </ErrorBoundary>
          </div>
          <AdminFooter />
        </main>
        <HistoryNavigationFab />
        {/* <BackToTopFab /> */}
      </div>
    </DashboardInvoiceDrillDownProvider>
  );
}
