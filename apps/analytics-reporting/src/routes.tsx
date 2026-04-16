import type { RouteObject } from "react-router-dom";
import { AnalyticsModuleLayout } from "./layouts/AnalyticsModuleLayout";
import { BookingAnalyticsPage } from "./pages/BookingAnalyticsPage";
import { OccupancyAnalyticsPage } from "./pages/OccupancyAnalyticsPage";
import { OverviewPage } from "./pages/OverviewPage";
import { ReportsPage } from "./pages/ReportsPage";
import { RevenueAnalyticsPage } from "./pages/RevenueAnalyticsPage";

export const analyticsReportingRoutes: RouteObject = {
  path: "analytics",
  element: <AnalyticsModuleLayout />,
  children: [
    { index: true, element: <OverviewPage /> },
    { path: "occupancy", element: <OccupancyAnalyticsPage /> },
    { path: "revenue", element: <RevenueAnalyticsPage /> },
    { path: "bookings", element: <BookingAnalyticsPage /> },
    { path: "reports", element: <ReportsPage /> },
  ],
};
