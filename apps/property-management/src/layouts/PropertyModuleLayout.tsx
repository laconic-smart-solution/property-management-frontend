import { Outlet } from "react-router-dom";
import { PrtyQueryProvider } from "@property-management/shared/providers/PrtyQueryProvider";

export function PropertyModuleLayout() {
  return (
    <PrtyQueryProvider>
      <Outlet />
    </PrtyQueryProvider>
  );
}
