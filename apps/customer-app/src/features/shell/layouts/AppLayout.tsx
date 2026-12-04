import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { AnnouncementDetailDialog } from "@customer-app/features/announcements/components/AnnouncementDetailDialog";
import { UrgentAnnouncementBanner } from "@customer-app/features/announcements/components/UrgentAnnouncementBanner";
import { BookingAssistantWidget } from "@customer-app/features/faq/components/BookingAssistantWidget";
import { BreadcrumbLabelProvider } from "@customer-app/features/shell/components/BreadcrumbLabelContext";
import { SiteBreadcrumb } from "@customer-app/features/shell/components/SiteBreadcrumb";
import { MobileBottomNav } from "@customer-app/features/shell/components/MobileBottomNav";
import { SiteFooter } from "@customer-app/features/shell/components/SiteFooter";
import { MaintenanceTicketsProvider } from "@customer-app/features/maintenance/context/MaintenanceTicketsContext";
import { useMaintenanceTickets } from "@customer-app/features/maintenance/context/MaintenanceTicketsContext";
import { SiteHeader } from "@customer-app/features/shell/components/SiteHeader";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { useCustomerNotificationSocket } from "@customer-app/shared/hooks/useCustomerNotificationSocket";
import { resolveAuthServerUserId } from "@customer-app/shared/lib/customer-auth-server-user-id";
import type { CustomerAnnouncement } from "@customer-app/shared/types/customer-announcement.types";

function isMessagesPath(pathname: string): boolean {
  const path = pathname.split("?")[0] ?? "";
  return path === "/messages" || path.startsWith("/messages/");
}

function isMultiBookingDeskPath(pathname: string): boolean {
  const path = pathname.split("?")[0] ?? "";
  return path === "/bookings/new";
}

/** Booking detail has a chat sidebar alongside the content and wants the full content width. */
function isBookingDetailPath(pathname: string): boolean {
  const path = pathname.split("?")[0] ?? "";
  return /^\/bookings\/\d+$/.test(path);
}

/**
 * Signed-in / app area: flat top navigation on desktop, bottom tab bar on phones/tablets.
 */
export function AppLayout() {
  const session = useAuthSession();
  const { pathname } = useLocation();
  const messagesLayout = isMessagesPath(pathname);
  const deskLayout = isMultiBookingDeskPath(pathname);
  const fullBleedLayout = messagesLayout || deskLayout;
  const wideLayout = isBookingDetailPath(pathname);
  const authServerUserId = resolveAuthServerUserId(session);
  useCustomerNotificationSocket(authServerUserId);
  const [openAnnouncement, setOpenAnnouncement] =
    useState<CustomerAnnouncement | null>(null);

  return (
    <BreadcrumbLabelProvider>
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      {deskLayout ? null : <SiteBreadcrumb />}
      <UrgentAnnouncementBanner onView={setOpenAnnouncement} />
      <main className="flex min-h-0 flex-1 flex-col">
        <div
          className={
            fullBleedLayout
              ? "flex min-h-0 flex-1 flex-col"
              : wideLayout
                ? "w-full flex-1 px-4 py-6 sm:px-6"
                : "mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6"
          }
        >
          <MaintenanceTicketsProvider>
            <AppContent />
          </MaintenanceTicketsProvider>
        </div>
      </main>
      <AnnouncementDetailDialog
        announcement={openAnnouncement}
        open={!!openAnnouncement}
        onOpenChange={(next) => {
          if (!next) setOpenAnnouncement(null);
        }}
      />
      {fullBleedLayout ? null : <SiteFooter variant="app" />}
      {deskLayout ? null : (
        <BookingAssistantWidget className={messagesLayout ? "hidden md:block" : undefined} />
      )}
      <MobileBottomNav />
    </div>
    </BreadcrumbLabelProvider>
  );
}

function AppContent() {
  const { refresh } = useMaintenanceTickets();

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Outlet />
    </div>
  );
}
