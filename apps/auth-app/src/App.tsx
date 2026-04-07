import { Navigate, createBrowserRouter, RouterProvider } from "react-router-dom";
import { AuthHydrate, authShellRoutes } from "@repo/auth-ui";
import { Toaster } from "@repo/ui";

const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/login" replace /> },
  ...authShellRoutes,
]);

export function App() {
  return (
    <>
      <AuthHydrate />
      <RouterProvider router={router} />
      <Toaster />
    </>
  );
}
