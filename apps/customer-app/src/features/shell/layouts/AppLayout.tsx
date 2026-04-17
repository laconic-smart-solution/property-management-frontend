import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { AnnouncementDetailDialog } from "@customer-app/features/announcements/components/AnnouncementDetailDialog";
import { UrgentAnnouncementBanner } from "@customer-app/features/announcements/components/UrgentAnnouncementBanner";
import { BookingAssistantWidget } from "@customer-app/features/faq/components/BookingAssistantWidget";
import { SiteFooter } from "@customer-app/features/shell/components/SiteFooter";
import { MaintenanceTicketsProvider } from "@customer-app/features/maintenance/context/MaintenanceTicketsContext";
import { useMaintenanceTickets } from "@customer-app/features/maintenance/context/MaintenanceTicketsContext";
import { SiteHeader } from "@customer-app/features/shell/components/SiteHeader";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { useCustomerNotificationSocket } from "@customer-app/shared/hooks/useCustomerNotificationSocket";
import { resolveAuthServerUserId } from "@customer-app/shared/lib/customer-auth-server-user-id";
import type { CustomerAnnouncement } from "@customer-app/shared/types/customer-announcement.types";

/**
 * Signed-in / app area: top navigation only (no sidebar, no bottom tab bar).
 */
export function AppLayout() {
  const session = useAuthSession();
  const authServerUserId = resolveAuthServerUserId(session);
  useCustomerNotificationSocket(authServerUserId);
  const [openAnnouncement, setOpenAnnouncement] =
    useState<CustomerAnnouncement | null>(null);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader variant="app" />
      <UrgentAnnouncementBanner onView={setOpenAnnouncement} />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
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
      <SiteFooter variant="app" />
      <BookingAssistantWidget />
    </div>
  );
}

function AppContent() {
  const { refresh } = useMaintenanceTickets();

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return <Outlet />;
}
