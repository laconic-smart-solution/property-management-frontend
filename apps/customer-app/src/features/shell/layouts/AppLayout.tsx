import { Outlet } from "react-router-dom";
import { SiteHeader } from "@customer-app/features/shell/components/SiteHeader";

/**
 * Signed-in / app area: top navigation only (no sidebar, no bottom tab bar).
 */
export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader variant="app" />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
