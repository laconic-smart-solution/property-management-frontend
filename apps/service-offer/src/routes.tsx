import type { RouteObject } from "react-router-dom";
import { ServiceOfferModuleLayout } from "@service-offer/layouts/ServiceOfferModuleLayout";
import { ServiceOfferCreatePage } from "@service-offer/pages/ServiceOfferCreatePage";
import { ServiceOfferEditPage } from "@service-offer/pages/ServiceOfferEditPage";
import { ServiceOfferListPage } from "@service-offer/pages/ServiceOfferListPage";

export const serviceOfferRoutes: RouteObject = {
  path: "service-offer",
  element: <ServiceOfferModuleLayout />,
  children: [
    { index: true, element: <ServiceOfferListPage /> },
    { path: "new", element: <ServiceOfferCreatePage /> },
    { path: ":serviceId/edit", element: <ServiceOfferEditPage /> },
  ],
};
