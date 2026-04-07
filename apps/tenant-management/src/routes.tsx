import type { RouteObject } from "react-router-dom";
import { PassthroughLayout } from "@tenant-management/layouts/PassthroughLayout";
import { TenantModuleLayout } from "@tenant-management/layouts/TenantModuleLayout";
import { CustomerDetailPage } from "@tenant-management/pages/CustomerDetailPage";
import { CustomerListPage } from "@tenant-management/pages/CustomerListPage";

export const tenantManagementRoutes: RouteObject = {
  path: "tenants",
  element: <TenantModuleLayout />,
  children: [
    { index: true, element: <CustomerListPage /> },
    {
      path: ":customerId",
      element: <PassthroughLayout />,
      children: [{ index: true, element: <CustomerDetailPage /> }],
    },
  ],
};
