import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { AuthHydrate } from "@repo/auth-ui";
import { Toaster } from "@repo/ui";
import { customerRoutes } from "@customer-app/routes";

const router = createBrowserRouter(customerRoutes);

export function App() {
  return (
    <>
      <AuthHydrate />
      <RouterProvider router={router} />
      <Toaster />
    </>
  );
}
