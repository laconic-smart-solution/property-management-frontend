import type { RouteObject } from "react-router-dom";
import { MaintenanceModuleLayout } from "./layouts/MaintenanceModuleLayout";
import { MaintenanceInboxPage } from "./pages/MaintenanceInboxPage";
import { MaintenanceTicketDetailPage } from "./pages/MaintenanceTicketDetailPage";
import { MaintenanceUnitsPage } from "./pages/MaintenanceUnitsPage";

export const maintenanceServiceRoutes: RouteObject = {
  path: "maintenance",
  element: <MaintenanceModuleLayout />,
  children: [
    { index: true, element: <MaintenanceInboxPage /> },
    { path: "units", element: <MaintenanceUnitsPage /> },
    { path: "tickets/:ticketId", element: <MaintenanceTicketDetailPage /> },
  ],
};
