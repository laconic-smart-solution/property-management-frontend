import { Outlet } from "react-router-dom";
import { SvoQueryProvider } from "@service-offer/shared/providers/SvoQueryProvider";

export function ServiceOfferModuleLayout() {
  return (
    <SvoQueryProvider>
      <Outlet />
    </SvoQueryProvider>
  );
}
