import type { RouteObject } from "react-router-dom";
import { ServiceOfferModuleLayout } from "@service-offer/layouts/ServiceOfferModuleLayout";
import { ServiceOfferContractCreatePage } from "@service-offer/pages/ServiceOfferContractCreatePage";
import { ServiceOfferContractDetailPage } from "@service-offer/pages/ServiceOfferContractDetailPage";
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
    { path: ":serviceId/contracts/new", element: <ServiceOfferContractCreatePage /> },
    { path: ":serviceId/contracts/:contractId", element: <ServiceOfferContractDetailPage /> },
    { path: ":serviceId/contracts/:contractId/edit", element: <ServiceOfferContractEditPage /> },
    { path: ":serviceId/edit", element: <ServiceOfferEditPage /> },
    { path: ":serviceId", element: <ServiceOfferDetailPage /> },
  ],
};
