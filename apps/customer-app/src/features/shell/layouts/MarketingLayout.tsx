import { Outlet, useLocation } from "react-router-dom";
import { BookingAssistantWidget } from "@customer-app/features/faq/components/BookingAssistantWidget";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { BreadcrumbLabelProvider } from "@customer-app/features/shell/components/BreadcrumbLabelContext";
import { SiteBreadcrumb } from "@customer-app/features/shell/components/SiteBreadcrumb";
import { MobileBottomNav } from "@customer-app/features/shell/components/MobileBottomNav";
import { SiteFooter } from "@customer-app/features/shell/components/SiteFooter";
import { SiteHeader } from "@customer-app/features/shell/components/SiteHeader";

function isExploreBrowsePath(pathname: string): boolean {
  const path = pathname.split("?")[0] ?? "";
  if (path === "/explore" || path === "/explore/units") return true;
  if (path.startsWith("/explore/projects")) return true;
  if (path.startsWith("/explore/buildings")) return true;
  if (path.startsWith("/explore/floors")) return true;
  if (path === "/explore/floor-plan" || path.startsWith("/explore/floor-plan/")) return true;
  return false;
}

export function MarketingLayout() {
  const { pathname } = useLocation();
  const hideFooter = isExploreBrowsePath(pathname);
  const session = useAuthSession();

  return (
    <BreadcrumbLabelProvider>
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader />
      <SiteBreadcrumb />
      <main className="flex-1">
        <Outlet />
      </main>
      {hideFooter ? null : <SiteFooter variant="marketing" />}
      {/* The assistant API needs a signed-in user, so it is not offered to guests. */}
      {session ? <BookingAssistantWidget /> : null}
      <MobileBottomNav />
    </div>
    </BreadcrumbLabelProvider>
  );
}

