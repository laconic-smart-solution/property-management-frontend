import type { RouteObject } from "react-router-dom";
import { RentalServiceModuleLayout } from "@rental-service/layouts/RentalServiceModuleLayout";
import { RentalContractCreatePage } from "@rental-service/pages/RentalContractCreatePage";
import { RentalContractDetailPage } from "@rental-service/pages/RentalContractDetailPage";
import { RentalContractEditPage } from "@rental-service/pages/RentalContractEditPage";
import { RentalContractsListPage } from "@rental-service/pages/RentalContractsListPage";

export const rentalServiceRoutes: RouteObject = {
  path: "rental-service",
  element: <RentalServiceModuleLayout />,
  children: [
    { index: true, element: <RentalContractsListPage /> },
    { path: "new", element: <RentalContractCreatePage /> },
    { path: ":contractId/edit", element: <RentalContractEditPage /> },
    { path: ":contractId", element: <RentalContractDetailPage /> },
  ],
};
