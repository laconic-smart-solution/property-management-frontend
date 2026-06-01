import type { RouteObject } from "react-router-dom";
import { authShellRoutes } from "@repo/auth-ui";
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
import { AboutPage } from "@customer-app/features/marketing/pages/AboutPage";
import { ContactPage } from "@customer-app/features/marketing/pages/ContactPage";
import { CookiePolicyPage } from "@customer-app/features/marketing/pages/CookiePolicyPage";
import { PrivacyPolicyPage } from "@customer-app/features/marketing/pages/PrivacyPolicyPage";
import { TermsOfServicePage } from "@customer-app/features/marketing/pages/TermsOfServicePage";
import { LeaseAgreementPreviewPage } from "@customer-app/features/leases/pages/LeaseAgreementPreviewPage";
import { LeaseDetailPage } from "@customer-app/features/leases/pages/LeaseDetailPage";
import { LeaseListPage } from "@customer-app/features/leases/pages/LeaseListPage";
import { RentalContractDetailPage } from "@customer-app/features/leases/pages/RentalContractDetailPage";
import { LeaseMaintenanceDetailPage } from "@customer-app/features/maintenance/pages/LeaseMaintenanceDetailPage";
import { LeaseMaintenanceListPage } from "@customer-app/features/maintenance/pages/LeaseMaintenanceListPage";
import { LeaseMaintenanceNewPage } from "@customer-app/features/maintenance/pages/LeaseMaintenanceNewPage";
import { MaintenancePaymentReceiptPage } from "@customer-app/features/maintenance/pages/MaintenancePaymentReceiptPage";
import { ChatThreadPage } from "@customer-app/features/messaging/pages/ChatThreadPage";
import { MessagesPage } from "@customer-app/features/messaging/pages/MessagesPage";
import { NotificationsPage } from "@customer-app/features/notifications/pages/NotificationsPage";
import { CustomerInvoiceDetailPage } from "@customer-app/features/invoices/pages/CustomerInvoiceDetailPage";
import { CustomerInvoiceListPage } from "@customer-app/features/invoices/pages/CustomerInvoiceListPage";
import { HoldingDepositDetailPage } from "@customer-app/features/holding-deposits/pages/HoldingDepositDetailPage";
import { HoldingDepositListPage } from "@customer-app/features/holding-deposits/pages/HoldingDepositListPage";
import { ProfileDocumentsPage } from "@customer-app/features/account/pages/ProfileDocumentsPage";
import { ProfileEditPage } from "@customer-app/features/account/pages/ProfileEditPage";
import { ProfileLeasePage } from "@customer-app/features/account/pages/ProfileLeasePage";
import { ProfileNotificationSettingsPage } from "@customer-app/features/account/pages/ProfileNotificationSettingsPage";
import { ProfilePage } from "@customer-app/features/account/pages/ProfilePage";
import { AppLayout } from "@customer-app/features/shell/layouts/AppLayout";
import { MarketingLayout } from "@customer-app/features/shell/layouts/MarketingLayout";
import {
  NavigateOrgTo,
  OrganizationRouteLayout,
} from "@customer-app/shared/context/CustomerOrganizationContext";
import { CustomerRootPage } from "@customer-app/pages/CustomerRootPage";
import { NotFoundPage } from "@customer-app/pages/NotFoundPage";

/** Customer routes: `/:organizationCode/*` (org from URL + GET `/api/v1/organizations/code/{code}`); `/` is a short explainer only. */
export const customerRoutes: RouteObject[] = [
  { path: "/", element: <CustomerRootPage /> },
  {
    path: ":organizationCode",
    element: <OrganizationRouteLayout />,
    children: [
      ...authShellRoutes,
      {
        element: <MarketingLayout />,
        children: [
          { index: true, element: <LandingPage /> },
          { path: "about", element: <AboutPage /> },
          { path: "contact", element: <ContactPage /> },
          { path: "terms", element: <TermsOfServicePage /> },
          { path: "privacy", element: <PrivacyPolicyPage /> },
          { path: "cookies", element: <CookiePolicyPage /> },
          {
            path: "explore",
            element: <NavigateOrgTo to="explore/units" />,
          },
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
          {
            path: "explore/floor-plan",
            element: <NavigateOrgTo to="explore/units" />,
          },
          { path: "explore/:unitId", element: <SpaceDetailPage /> },
          { path: "*", element: <NotFoundPage /> },
        ],
      },
      {
        element: <AppLayout />,
        children: [
          { path: "dashboard", element: <DashboardPage /> },
          {
            path: "bookings/:bookingId/confirmation",
            element: <BookingConfirmationPage />,
          },
          { path: "bookings/:bookingId/modify", element: <ModifyBookingPage /> },
          { path: "bookings/:bookingId/receipt", element: <PaymentReceiptPage /> },
          { path: "bookings/:bookingId", element: <BookingDetailPage /> },
          { path: "bookings", element: <BookingsPage /> },
          { path: "invoices", element: <CustomerInvoiceListPage /> },
          { path: "invoices/:invoiceId", element: <CustomerInvoiceDetailPage /> },
          { path: "holding-deposits", element: <HoldingDepositListPage /> },
          {
            path: "holding-deposits/:agreementId",
            element: <HoldingDepositDetailPage />,
          },
          { path: "leases", element: <LeaseListPage /> },
          { path: "leases/rental/:rentalContractId", element: <RentalContractDetailPage /> },
          {
            path: "leases/:leaseId/agreement-preview",
            element: <LeaseAgreementPreviewPage />,
          },
          { path: "leases/:leaseId", element: <LeaseDetailPage /> },
          { path: "leases/:leaseId/maintenance/new", element: <LeaseMaintenanceNewPage /> },
          {
            path: "leases/:leaseId/maintenance/:ticketId/receipt",
            element: <MaintenancePaymentReceiptPage />,
          },
          {
            path: "leases/:leaseId/maintenance/:ticketId",
            element: <LeaseMaintenanceDetailPage />,
          },
          { path: "leases/:leaseId/maintenance", element: <LeaseMaintenanceListPage /> },
          {
            path: "maintenance",
            element: <NavigateOrgTo to="leases" />,
          },
          {
            path: "maintenance/*",
            element: <NavigateOrgTo to="leases" />,
          },
          { path: "messages/:conversationId", element: <ChatThreadPage /> },
          { path: "messages", element: <MessagesPage /> },
          { path: "notifications", element: <NotificationsPage /> },
          { path: "profile/edit", element: <ProfileEditPage /> },
          { path: "profile/documents", element: <ProfileDocumentsPage /> },
          {
            path: "profile/notifications",
            element: <ProfileNotificationSettingsPage />,
          },
          { path: "profile/lease", element: <ProfileLeasePage /> },
          { path: "profile", element: <ProfilePage /> },
          { path: "*", element: <NotFoundPage /> },
        ],
      },
    ],
  },
];
