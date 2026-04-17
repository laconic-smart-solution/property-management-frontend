import { useMemo } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import {
  ALL_KNOWN_MODULES_FOR_ROUTING,
  createAdminRouteObjects,
  useModuleAuthorization,
} from "@/modules";

function allowedModulesKey(allowed: ReadonlySet<string>): string {
  return [...allowed].sort().join(",");
}

export function AppRouter() {
  const { allowedModules, isLoading } = useModuleAuthorization();

  const routingAllowedModules = isLoading
    ? ALL_KNOWN_MODULES_FOR_ROUTING
    : allowedModules;

  const router = useMemo(() => {
    return createBrowserRouter(createAdminRouteObjects(routingAllowedModules));
  }, [routingAllowedModules]);

  const key = useMemo(
    () => (isLoading ? "modules-pending" : allowedModulesKey(allowedModules)),
    [isLoading, allowedModules],
  );

  return <RouterProvider key={key} router={router} />;
}
