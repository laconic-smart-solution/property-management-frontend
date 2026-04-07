import { useMemo } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { createAdminRouteObjects, useModuleAuthorization } from "@/modules";

function allowedModulesKey(allowed: ReadonlySet<string>): string {
  return [...allowed].sort().join(",");
}

export function AppRouter() {
  const { allowedModules } = useModuleAuthorization();

  const router = useMemo(() => {
    return createBrowserRouter(createAdminRouteObjects(allowedModules));
  }, [allowedModules]);

  const key = useMemo(
    () => allowedModulesKey(allowedModules),
    [allowedModules],
  );

  return <RouterProvider key={key} router={router} />;
}
