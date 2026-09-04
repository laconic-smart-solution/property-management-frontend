import { Outlet } from "react-router-dom";
import { ErrorBoundary } from "@repo/ui";
import { AdminFooter } from "@/components/shell/AdminFooter";
import { HistoryNavigationFab } from "@/components/shell/HistoryNavigationFab";
import { TopBar } from "@/components/shell/TopBar";

export function AdminLayout() {
  return (
    <div className="flex h-dvh min-h-0 flex-col overflow-hidden bg-background">
      <TopBar />
      <main className="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-y-contain [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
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
  );
}
