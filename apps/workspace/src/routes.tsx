import type { RouteObject } from "react-router-dom";
import WorkspaceBuilder from "@workspace/builder/WorkspaceBuilder";
import { WorkspaceModuleLayout } from "@workspace/layouts/WorkspaceModuleLayout";
import { WorkspaceInventoryPage } from "@workspace/pages/WorkspaceInventoryPage";
import { WorkspaceOverviewPage } from "@workspace/pages/WorkspaceOverviewPage";
import { WorkspacePeoplePage } from "@workspace/pages/WorkspacePeoplePage";

export const workspaceRoutes: RouteObject = {
  path: "workspace",
  element: <WorkspaceModuleLayout />,
  children: [
    { index: true, element: <WorkspaceOverviewPage /> },
    { path: "inventory", element: <WorkspaceInventoryPage /> },
    { path: "people", element: <WorkspacePeoplePage /> },
    { path: "builder", element: <WorkspaceBuilder /> },
  ],
};
