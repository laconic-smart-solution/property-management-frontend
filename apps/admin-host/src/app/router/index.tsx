import { createBrowserRouter, Navigate, RouterProvider } from "react-router-dom";
import { propertyManagementRoutes } from "@repo/property-management";
import { AdminLayout } from "@/components/shell/AdminLayout";
import { DashboardPage } from "@/pages/DashboardPage";
import { PlaceholderPage } from "@/pages/PlaceholderPage";

const router = createBrowserRouter([
  {
    path: "/",
    element: <AdminLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      {
        path: "bookings",
        element: (
          <PlaceholderPage title="Booking & Reservation" />
        ),
      },
      {
        path: "tenants",
        element: <PlaceholderPage title="Tenant & Customer" />,
      },
      {
        path: "billing",
        element: <PlaceholderPage title="Billing & Payment" />,
      },
      {
        path: "maintenance",
        element: <PlaceholderPage title="Maintenance & Service" />,
      },
      {
        path: "communications",
        element: (
          <PlaceholderPage title="Communication & Notification" />
        ),
      },
      {
        path: "analytics",
        element: <PlaceholderPage title="Analytics & Reporting" />,
      },
      {
        path: "users",
        element: <PlaceholderPage title="User & Access Control" />,
      },
      {
        path: "integrations",
        element: <PlaceholderPage title="Integration & API" />,
      },
      {
        path: "documents",
        element: <PlaceholderPage title="Document Management" />,
      },
      propertyManagementRoutes,
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
