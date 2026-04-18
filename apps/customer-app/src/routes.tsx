import type { RouteObject } from "react-router-dom";
import { Navigate } from "react-router-dom";
import { authShellRoutes } from "@repo/auth-ui";
import { BillingPage } from "@customer-app/features/billing/pages/BillingPage";
import { InvoiceDetailPage } from "@customer-app/features/billing/pages/InvoiceDetailPage";
import { InvoicePayPage } from "@customer-app/features/billing/pages/InvoicePayPage";
import { PaymentHistoryPage } from "@customer-app/features/billing/pages/PaymentHistoryPage";
import { BookingConfirmationPage } from "@customer-app/features/booking/pages/BookingConfirmationPage";
import { BookingDetailPage } from "@customer-app/features/booking/pages/BookingDetailPage";
import { PaymentReceiptPage } from "@customer-app/features/booking/pages/PaymentReceiptPage";
import { BookingsPage } from "@customer-app/features/booking/pages/BookingsPage";
import { ModifyBookingPage } from "@customer-app/features/booking/pages/ModifyBookingPage";
import { DashboardPage } from "@customer-app/features/dashboard/pages/DashboardPage";
import { SpaceDetailPage } from "@customer-app/features/explore/pages/SpaceDetailPage";
import { ExploreAllUnitsPage } from "@customer-app/features/explore/pages/ExploreAllUnitsPage";
import { ExploreBuildingUnitsPage } from "@customer-app/features/explore/pages/ExploreBuildingUnitsPage";
import { ExploreBuildingsListPage } from "@customer-app/features/explore/pages/ExploreBuildingsListPage";
import { ExploreFloorUnitsPage } from "@customer-app/features/explore/pages/ExploreFloorUnitsPage";
import { ExploreFloorsListPage } from "@customer-app/features/explore/pages/ExploreFloorsListPage";
import { ExploreProjectUnitsPage } from "@customer-app/features/explore/pages/ExploreProjectUnitsPage";
import { ExploreProjectsListPage } from "@customer-app/features/explore/pages/ExploreProjectsListPage";
import { LandingPage } from "@customer-app/features/landing/pages/LandingPage";
import { LeaseDetailPage } from "@customer-app/features/leases/pages/LeaseDetailPage";
import { LeaseListPage } from "@customer-app/features/leases/pages/LeaseListPage";
import { LeaseMaintenanceDetailPage } from "@customer-app/features/maintenance/pages/LeaseMaintenanceDetailPage";
import { LeaseMaintenanceListPage } from "@customer-app/features/maintenance/pages/LeaseMaintenanceListPage";
import { LeaseMaintenanceNewPage } from "@customer-app/features/maintenance/pages/LeaseMaintenanceNewPage";
import { ChatThreadPage } from "@customer-app/features/messaging/pages/ChatThreadPage";
import { MessagesPage } from "@customer-app/features/messaging/pages/MessagesPage";
import { NotificationsPage } from "@customer-app/features/notifications/pages/NotificationsPage";
import { ProfileDocumentsPage } from "@customer-app/features/account/pages/ProfileDocumentsPage";
import { ProfileEditPage } from "@customer-app/features/account/pages/ProfileEditPage";
import { ProfileLeasePage } from "@customer-app/features/account/pages/ProfileLeasePage";
import { ProfileNotificationSettingsPage } from "@customer-app/features/account/pages/ProfileNotificationSettingsPage";
import { ProfilePage } from "@customer-app/features/account/pages/ProfilePage";
import { ProfilePaymentMethodsPage } from "@customer-app/features/account/pages/ProfilePaymentMethodsPage";
import { AppLayout } from "@customer-app/features/shell/layouts/AppLayout";
import { MarketingLayout } from "@customer-app/features/shell/layouts/MarketingLayout";

/** Customer routes: marketing is public; app shell is gated by `RequireCustomerSession`. */
export const customerRoutes: RouteObject[] = [
  ...authShellRoutes,
  {
    path: "/",
    element: <MarketingLayout />,
    children: [{ index: true, element: <LandingPage /> }],
  },
  {
    element: <AppLayout />,
    children: [
      { path: "dashboard", element: <DashboardPage /> },
      { path: "explore", element: <Navigate to="/explore/units" replace /> },
      { path: "explore/units", element: <ExploreAllUnitsPage /> },
      {
        path: "explore/projects/:projectId/units",
        element: <ExploreProjectUnitsPage />,
      },
      { path: "explore/projects", element: <ExploreProjectsListPage /> },
      {
        path: "explore/buildings/:buildingId/units",
        element: <ExploreBuildingUnitsPage />,
      },
      { path: "explore/buildings", element: <ExploreBuildingsListPage /> },
      { path: "explore/floors/:floorId", element: <ExploreFloorUnitsPage /> },
      { path: "explore/floors", element: <ExploreFloorsListPage /> },
      { path: "explore/floor-plan", element: <Navigate to="/explore/units" replace /> },
      { path: "explore/:unitId", element: <SpaceDetailPage /> },
      {
        path: "bookings/:bookingId/confirmation",
        element: <BookingConfirmationPage />,
      },
      { path: "bookings/:bookingId/modify", element: <ModifyBookingPage /> },
      { path: "bookings/:bookingId/receipt", element: <PaymentReceiptPage /> },
      { path: "bookings/:bookingId", element: <BookingDetailPage /> },
      { path: "bookings", element: <BookingsPage /> },
      { path: "billing/history", element: <PaymentHistoryPage /> },
      { path: "billing/:invoiceId/pay", element: <InvoicePayPage /> },
      { path: "billing/:invoiceId", element: <InvoiceDetailPage /> },
      { path: "billing", element: <BillingPage /> },
      { path: "leases", element: <LeaseListPage /> },
      { path: "leases/:leaseId", element: <LeaseDetailPage /> },
      { path: "leases/:leaseId/maintenance/new", element: <LeaseMaintenanceNewPage /> },
      {
        path: "leases/:leaseId/maintenance/:ticketId",
        element: <LeaseMaintenanceDetailPage />,
      },
      { path: "leases/:leaseId/maintenance", element: <LeaseMaintenanceListPage /> },
      { path: "maintenance", element: <Navigate to="/leases" replace /> },
      { path: "maintenance/*", element: <Navigate to="/leases" replace /> },
      { path: "messages/:conversationId", element: <ChatThreadPage /> },
      { path: "messages", element: <MessagesPage /> },
      { path: "notifications", element: <NotificationsPage /> },
      { path: "profile/edit", element: <ProfileEditPage /> },
      { path: "profile/documents", element: <ProfileDocumentsPage /> },
      {
        path: "profile/payment-methods",
        element: <ProfilePaymentMethodsPage />,
      },
      {
        path: "profile/notifications",
        element: <ProfileNotificationSettingsPage />,
      },
      { path: "profile/lease", element: <ProfileLeasePage /> },
      { path: "profile", element: <ProfilePage /> },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
];
