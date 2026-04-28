import type { RouteObject } from "react-router-dom";
import { PassthroughLayout } from "@property-management/layouts/PassthroughLayout";
import { PropertyModuleLayout } from "@property-management/layouts/PropertyModuleLayout";
import { BuildingDetailPage } from "@property-management/pages/BuildingDetailPage";
import { FloorDetailPage } from "@property-management/pages/FloorDetailPage";
import { PropertyHierarchyPage } from "@property-management/pages/PropertyHierarchyPage";
import { ProjectDetailPage } from "@property-management/pages/ProjectDetailPage";
import { ProjectListPage } from "@property-management/pages/ProjectListPage";
import { UnitDetailRedirectPage } from "@property-management/pages/UnitDetailRedirectPage";
import { UnitDetailPage } from "@property-management/pages/UnitDetailPage";

export const propertyManagementRoutes: RouteObject = {
  path: "properties",
  element: <PropertyModuleLayout />,
  children: [
    { index: true, element: <ProjectListPage /> },
    { path: "overall", element: <PropertyHierarchyPage /> },
    { path: "units/:unitId", element: <UnitDetailRedirectPage /> },
    {
      path: ":projectId",
      element: <PassthroughLayout />,
      children: [
        { index: true, element: <ProjectDetailPage /> },
        {
          path: "buildings/:buildingId",
          element: <PassthroughLayout />,
          children: [
            { index: true, element: <BuildingDetailPage /> },
            {
              path: "floors/:floorId",
              element: <PassthroughLayout />,
              children: [
                { index: true, element: <FloorDetailPage /> },
                { path: "units/:unitId", element: <UnitDetailPage /> },
              ],
            },
          ],
        },
      ],
    },
  ],
};
