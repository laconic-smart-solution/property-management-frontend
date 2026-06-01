import type { RouteObject } from "react-router-dom";
import { ContractAgreementModuleLayout } from "@contract-agreement/layouts/ContractAgreementModuleLayout";
import { ContractCreatePage } from "@contract-agreement/pages/ContractCreatePage";
import { ContractsListPage } from "@contract-agreement/pages/ContractsListPage";
import {
  HoldingDepositLegacyDetailRedirect,
  HoldingDepositLegacyEditRedirect,
  HoldingDepositLegacyListRedirect,
  HoldingDepositLegacyNewRedirect,
} from "@contract-agreement/pages/HoldingDepositLegacyRedirects";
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
    { path: "holding-deposits", element: <HoldingDepositLegacyListRedirect /> },
    { path: "holding-deposits/:agreementId", element: <HoldingDepositLegacyDetailRedirect /> },
    { path: "holding-deposits/:agreementId/edit", element: <HoldingDepositLegacyEditRedirect /> },
    { path: "holding-deposit/new", element: <HoldingDepositLegacyNewRedirect /> },
    { path: ":contractId/edit", element: <ServiceOfferContractEditPage /> },
    { path: ":contractId", element: <ServiceOfferContractDetailPage /> },
  ],
};
