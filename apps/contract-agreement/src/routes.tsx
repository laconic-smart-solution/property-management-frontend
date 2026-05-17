import type { RouteObject } from "react-router-dom";
import { ContractAgreementModuleLayout } from "@contract-agreement/layouts/ContractAgreementModuleLayout";
import { ContractCreatePage } from "@contract-agreement/pages/ContractCreatePage";
import { ContractsListPage } from "@contract-agreement/pages/ContractsListPage";
import { HoldingDepositDetailPage } from "@contract-agreement/pages/HoldingDepositDetailPage";
import { HoldingDepositFormPage } from "@contract-agreement/pages/HoldingDepositFormPage";
import { HoldingDepositListPage } from "@contract-agreement/pages/HoldingDepositListPage";
import { HoldingDepositAgreementPage } from "@contract-agreement/pages/HoldingDepositAgreementPage";
import {
  ServiceOfferContractDetailPage,
  ServiceOfferContractEditPage,
} from "@repo/service-offer";

export const contractAgreementRoutes: RouteObject = {
  path: "contracts",
  element: <ContractAgreementModuleLayout />,
  children: [
    { index: true, element: <ContractsListPage /> },
    { path: "new", element: <ContractCreatePage /> },
    { path: "holding-deposits", element: <HoldingDepositListPage /> },
    { path: "holding-deposits/:agreementId", element: <HoldingDepositDetailPage /> },
    { path: "holding-deposits/:agreementId/edit", element: <HoldingDepositFormPage /> },
    { path: "holding-deposit/new", element: <HoldingDepositAgreementPage /> },
    { path: ":contractId/edit", element: <ServiceOfferContractEditPage /> },
    { path: ":contractId", element: <ServiceOfferContractDetailPage /> },
  ],
};
