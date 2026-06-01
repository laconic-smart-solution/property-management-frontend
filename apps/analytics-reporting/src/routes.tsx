import type { RouteObject } from "react-router-dom";
import { AnalyticsModuleLayout } from "./layouts/AnalyticsModuleLayout";
import { BillingAnalyticsPage } from "./pages/BillingAnalyticsPage";
import { BookingAnalyticsPage } from "./pages/BookingAnalyticsPage";
import { OverviewPage } from "./pages/OverviewPage";
import { ReportsPage } from "./pages/ReportsPage";
import { RevenueAnalyticsPage } from "./pages/RevenueAnalyticsPage";
import { RoomAvailabilityPage } from "./pages/RoomAvailabilityPage";

export const analyticsReportingRoutes: RouteObject = {
  path: "analytics",
  element: <AnalyticsModuleLayout />,
  children: [
    { index: true, element: <OverviewPage /> },
    { path: "revenue", element: <RevenueAnalyticsPage /> },
    { path: "bookings", element: <BookingAnalyticsPage /> },
    { path: "billing", element: <BillingAnalyticsPage /> },
    { path: "room-availability", element: <RoomAvailabilityPage /> },
    { path: "reports", element: <ReportsPage /> },
  ],
};
