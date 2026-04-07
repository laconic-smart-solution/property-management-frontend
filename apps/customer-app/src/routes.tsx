import type { RouteObject } from "react-router-dom";
import { Navigate } from "react-router-dom";
import { authShellRoutes } from "@repo/auth-ui";
import { BillingPage } from "@customer-app/features/billing/pages/BillingPage";
import { InvoiceDetailPage } from "@customer-app/features/billing/pages/InvoiceDetailPage";
import { InvoicePayPage } from "@customer-app/features/billing/pages/InvoicePayPage";
import { PaymentHistoryPage } from "@customer-app/features/billing/pages/PaymentHistoryPage";
import { BookingConfirmationPage } from "@customer-app/features/booking/pages/BookingConfirmationPage";
import { BookingDetailPage } from "@customer-app/features/booking/pages/BookingDetailPage";
import { BookingsPage } from "@customer-app/features/booking/pages/BookingsPage";
import { ModifyBookingPage } from "@customer-app/features/booking/pages/ModifyBookingPage";
import { DashboardPage } from "@customer-app/features/dashboard/pages/DashboardPage";
import { ExplorePage } from "@customer-app/features/explore/pages/ExplorePage";
import { SpaceDetailPage } from "@customer-app/features/explore/pages/SpaceDetailPage";
import { FloorPlanViewerPage } from "@customer-app/features/floor-plan-viewer/pages/FloorPlanViewerPage";
import { LandingPage } from "@customer-app/features/landing/pages/LandingPage";
import { MaintenanceDetailPage } from "@customer-app/features/maintenance/pages/MaintenanceDetailPage";
import { MaintenanceListPage } from "@customer-app/features/maintenance/pages/MaintenanceListPage";
import { MaintenanceNewPage } from "@customer-app/features/maintenance/pages/MaintenanceNewPage";
import { ChatThreadPage } from "@customer-app/features/messaging/pages/ChatThreadPage";
import { MessagesPage } from "@customer-app/features/messaging/pages/MessagesPage";
import { NotificationsPage } from "@customer-app/features/notifications/pages/NotificationsPage";
import { ProfileDocumentsPage } from "@customer-app/features/account/pages/ProfileDocumentsPage";
import { ProfileEditPage } from "@customer-app/features/account/pages/ProfileEditPage";
import { ProfileLeasePage } from "@customer-app/features/account/pages/ProfileLeasePage";
import { ProfileNotificationSettingsPage } from "@customer-app/features/account/pages/ProfileNotificationSettingsPage";
import { ProfilePage } from "@customer-app/features/account/pages/ProfilePage";
import { ProfilePaymentMethodsPage } from "@customer-app/features/account/pages/ProfilePaymentMethodsPage";
import { RequireCustomerSession } from "@customer-app/features/shell/components/RequireCustomerSession";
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
    element: <RequireCustomerSession />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: "dashboard", element: <DashboardPage /> },
          { path: "explore", element: <ExplorePage /> },
          { path: "explore/floor-plan", element: <FloorPlanViewerPage /> },
          { path: "explore/:unitId", element: <SpaceDetailPage /> },
          {
            path: "bookings/:bookingId/confirmation",
            element: <BookingConfirmationPage />,
          },
          { path: "bookings/:bookingId/modify", element: <ModifyBookingPage /> },
          { path: "bookings/:bookingId", element: <BookingDetailPage /> },
          { path: "bookings", element: <BookingsPage /> },
          { path: "billing/history", element: <PaymentHistoryPage /> },
          { path: "billing/:invoiceId/pay", element: <InvoicePayPage /> },
          { path: "billing/:invoiceId", element: <InvoiceDetailPage /> },
          { path: "billing", element: <BillingPage /> },
          { path: "maintenance/new", element: <MaintenanceNewPage /> },
          { path: "maintenance/:requestId", element: <MaintenanceDetailPage /> },
          { path: "maintenance", element: <MaintenanceListPage /> },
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
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
];
