import { Outlet } from "react-router-dom";
import { RentalServiceQueryProvider } from "@rental-service/shared/providers/RentalServiceQueryProvider";

export function RentalServiceModuleLayout() {
  return (
    <RentalServiceQueryProvider>
      <Outlet />
    </RentalServiceQueryProvider>
  );
}
