import type { RouteObject } from "react-router-dom";
import { MaintenanceModuleLayout } from "./layouts/MaintenanceModuleLayout";
import { MaintenanceModuleHomePage } from "./pages/MaintenanceModuleHomePage";
import { MaintenanceRequestCreatePage } from "./pages/MaintenanceRequestCreatePage";
import { MaintenanceTicketDetailPage } from "./pages/MaintenanceTicketDetailPage";
import { MaintenanceUnitsPage } from "./pages/MaintenanceUnitsPage";

export const maintenanceServiceRoutes: RouteObject = {
  path: "maintenance",
  element: <MaintenanceModuleLayout />,
  children: [
    { index: true, element: <MaintenanceModuleHomePage /> },
    { path: "new", element: <MaintenanceRequestCreatePage /> },
    { path: "units", element: <MaintenanceUnitsPage /> },
    { path: "tickets/:ticketId", element: <MaintenanceTicketDetailPage /> },
  ],
};
