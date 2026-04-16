import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { AuthHydrate, AuthQueryProvider } from "@repo/auth-ui";
import { Toaster } from "@repo/ui";
import { CustomerQueryProvider } from "@customer-app/shared/providers/CustomerQueryProvider";
import { customerRoutes } from "@customer-app/routes";

const router = createBrowserRouter(customerRoutes);

export function App() {
  return (
    <>
      <AuthQueryProvider>
        <AuthHydrate />
        <CustomerQueryProvider>
          <RouterProvider router={router} />
        </CustomerQueryProvider>
      </AuthQueryProvider>
      <Toaster />
    </>
  );
}
