import type { RouteObject } from "react-router-dom";
import { PassthroughLayout } from "@tenant-management/layouts/PassthroughLayout";
import { TenantModuleLayout } from "@tenant-management/layouts/TenantModuleLayout";
import { CustomerDetailPage } from "@tenant-management/pages/CustomerDetailPage";
import { CustomerListPage } from "@tenant-management/pages/CustomerListPage";
import { LeaseAgreementPreviewPage } from "@tenant-management/pages/LeaseAgreementPreviewPage";
import { LeaseContractCreatePage } from "@tenant-management/pages/LeaseContractCreatePage";

export const tenantManagementRoutes: RouteObject = {
  path: "tenants",
  element: <TenantModuleLayout />,
  children: [
    { index: true, element: <CustomerListPage /> },
    { path: "contracts/new", element: <LeaseContractCreatePage /> },
    {
      path: "contracts/:contractId/preview",
      element: <LeaseAgreementPreviewPage />,
    },
    { path: "contracts/:contractId/edit", element: <LeaseContractCreatePage /> },
    {
      path: ":customerId",
      element: <PassthroughLayout />,
      children: [{ index: true, element: <CustomerDetailPage /> }],
    },
  ],
};
