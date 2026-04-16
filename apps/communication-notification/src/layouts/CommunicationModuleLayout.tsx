import { Outlet } from "react-router-dom";
import { CommQueryProvider } from "@communication-notification/shared/providers/CommQueryProvider";

export function CommunicationModuleLayout() {
  return (
    <CommQueryProvider>
      <Outlet />
    </CommQueryProvider>
  );
}
