import { Outlet } from "react-router-dom";
import { SiteFooter } from "@customer-app/features/shell/components/SiteFooter";
import { SiteHeader } from "@customer-app/features/shell/components/SiteHeader";

export function MarketingLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader variant="marketing" />
      <main className="flex-1">
        <Outlet />
      </main>
      <SiteFooter variant="marketing" />
    </div>
  );
}
