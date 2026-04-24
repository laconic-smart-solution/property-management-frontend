import type { RouteObject } from "react-router-dom";
import { Navigate } from "react-router-dom";
import { RolePermissionModuleLayout } from "@role-and-permission/layouts/RolePermissionModuleLayout";
import { RoleListPage } from "@role-and-permission/pages/RoleListPage";
import { RoleModuleBrowsePage } from "@role-and-permission/pages/RoleModuleBrowsePage";

export const roleAndPermissionRoutes: RouteObject = {
  path: "users",
  element: <RolePermissionModuleLayout />,
  children: [
    { index: true, element: <Navigate to="roles" replace /> },
    { path: "roles", element: <RoleListPage /> },
    { path: "roles/:roleId", element: <RoleModuleBrowsePage /> },
  ],
};
