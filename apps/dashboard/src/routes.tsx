import type { RouteObject } from "react-router-dom";
import DashboardBuilder from "@dashboard/builder/DashboardBuilder";
import { DashboardModuleLayout } from "@dashboard/layouts/DashboardModuleLayout";
import { DashboardInventoryPage } from "@dashboard/pages/DashboardInventoryPage";
import { DashboardOverviewPage } from "@dashboard/pages/DashboardOverviewPage";
import { DashboardPeoplePage } from "@dashboard/pages/DashboardPeoplePage";

export const dashboardRoutes: RouteObject = {
  path: "dashboard",
  element: <DashboardModuleLayout />,
  children: [
    { index: true, element: <DashboardOverviewPage /> },
    { path: "inventory", element: <DashboardInventoryPage /> },
    { path: "people", element: <DashboardPeoplePage /> },
    { path: "builder", element: <DashboardBuilder /> },
  ],
};
