import type { RouteObject } from "react-router-dom";
import { AnalyticsModuleLayout } from "./layouts/AnalyticsModuleLayout";
import { BillingAnalyticsPage } from "./pages/BillingAnalyticsPage";
import { BookingAnalyticsPage } from "./pages/BookingAnalyticsPage";
import { OverviewPage } from "./pages/OverviewPage";
import { ReportsPage } from "./pages/ReportsPage";
import { RevenueAnalyticsPage } from "./pages/RevenueAnalyticsPage";

export const analyticsReportingRoutes: RouteObject = {
  path: "analytics",
  element: <AnalyticsModuleLayout />,
  children: [
    { index: true, element: <OverviewPage /> },
    { path: "revenue", element: <RevenueAnalyticsPage /> },
    { path: "bookings", element: <BookingAnalyticsPage /> },
    { path: "billing", element: <BillingAnalyticsPage /> },
    { path: "reports", element: <ReportsPage /> },
  ],
};
