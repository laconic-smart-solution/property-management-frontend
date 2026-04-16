import type { RouteObject } from "react-router-dom";
import { Navigate } from "react-router-dom";
import { CommunicationModuleLayout } from "@communication-notification/layouts/CommunicationModuleLayout";
import { AnnouncementListPage } from "@communication-notification/pages/AnnouncementListPage";

export const communicationNotificationRoutes: RouteObject = {
  path: "communications",
  element: <CommunicationModuleLayout />,
  children: [
    { index: true, element: <Navigate to="announcements" replace /> },
    { path: "announcements", element: <AnnouncementListPage /> },
  ],
};
