import { Outlet } from "react-router-dom";
import { TnntQueryProvider } from "@tenant-management/shared/providers/TnntQueryProvider";

export function TenantModuleLayout() {
  return (
    <TnntQueryProvider>
      <Outlet />
    </TnntQueryProvider>
  );
}
