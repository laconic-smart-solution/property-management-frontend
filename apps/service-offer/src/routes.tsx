import type { RouteObject } from "react-router-dom";
import { ServiceOfferModuleLayout } from "@service-offer/layouts/ServiceOfferModuleLayout";
import { RedirectToContractsNewPage } from "@service-offer/pages/RedirectToContractsNewPage";
import { RedirectLilyContractDetailToContractsModule } from "@service-offer/pages/RedirectLilyContractDetailToContractsModule";
import { ServiceOfferContractEditPage } from "@service-offer/pages/ServiceOfferContractEditPage";
import { ServiceOfferCreatePage } from "@service-offer/pages/ServiceOfferCreatePage";
import { ServiceOfferDetailPage } from "@service-offer/pages/ServiceOfferDetailPage";
import { ServiceOfferEditPage } from "@service-offer/pages/ServiceOfferEditPage";
import { ServiceOfferListPage } from "@service-offer/pages/ServiceOfferListPage";

export const serviceOfferRoutes: RouteObject = {
  path: "service-offer",
  element: <ServiceOfferModuleLayout />,
  children: [
    { index: true, element: <ServiceOfferListPage /> },
    { path: "new", element: <ServiceOfferCreatePage /> },
    { path: ":serviceId/contracts/new", element: <RedirectToContractsNewPage /> },
    { path: ":serviceId/contracts/:contractId", element: <RedirectLilyContractDetailToContractsModule /> },
    { path: ":serviceId/contracts/:contractId/edit", element: <ServiceOfferContractEditPage /> },
    { path: ":serviceId/edit", element: <ServiceOfferEditPage /> },
    { path: ":serviceId", element: <ServiceOfferDetailPage /> },
  ],
};
