import type { RouteObject } from "react-router-dom";
import { Navigate } from "react-router-dom";
import { CommunicationModuleLayout } from "@communication-notification/layouts/CommunicationModuleLayout";
import { AnnouncementListPage } from "@communication-notification/pages/AnnouncementListPage";
import { ChatInboxPage } from "@communication-notification/pages/ChatInboxPage";
import { ChatThreadPage } from "@communication-notification/pages/ChatThreadPage";

export const communicationNotificationRoutes: RouteObject = {
  path: "communications",
  element: <CommunicationModuleLayout />,
  children: [
    { index: true, element: <Navigate to="announcements" replace /> },
    { path: "announcements", element: <AnnouncementListPage /> },
    { path: "chats", element: <ChatInboxPage /> },
    { path: "chats/:conversationId", element: <ChatThreadPage /> },
  ],
};
