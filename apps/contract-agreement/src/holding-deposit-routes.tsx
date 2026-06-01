import type { RouteObject } from "react-router-dom";
import { ContractAgreementModuleLayout } from "@contract-agreement/layouts/ContractAgreementModuleLayout";
import { HoldingDepositDetailPage } from "@contract-agreement/pages/HoldingDepositDetailPage";
import { HoldingDepositFormPage } from "@contract-agreement/pages/HoldingDepositFormPage";
import { HoldingDepositListPage } from "@contract-agreement/pages/HoldingDepositListPage";

export const holdingDepositAgreementRoutes: RouteObject = {
  path: "holding-deposit-agreements",
  element: <ContractAgreementModuleLayout />,
  children: [
    { index: true, element: <HoldingDepositListPage /> },
    { path: "new", element: <HoldingDepositFormPage /> },
    { path: ":agreementId", element: <HoldingDepositDetailPage /> },
    { path: ":agreementId/edit", element: <HoldingDepositFormPage /> },
  ],
};
