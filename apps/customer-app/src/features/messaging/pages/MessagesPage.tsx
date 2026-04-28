import { useMemo } from "react";
import { Navigate } from "react-router-dom";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { useCustomerSupportRoomResolve } from "@customer-app/shared/queries/customer-support-chat.query";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";

/** Customers have a single support thread with admin. Room id may come from env until the API exists. */
const DEFAULT_ROOM =
  import.meta.env.VITE_CUSTOMER_ADMIN_CHAT_ROOM_ID?.trim() || "support";

export function MessagesPage() {
  const { orgHref } = useCustomerOrganization();
  const session = useAuthSession();
  const userId = session?.user.id?.trim() || "";
  const userName = session?.user.name?.trim() || "";
  const fallbackRoom = userId
    ? `support-${userId.replace(/[^a-zA-Z0-9_-]/g, "-")}-general`
    : DEFAULT_ROOM;

  const { data, isPending, isError } = useCustomerSupportRoomResolve(
    userId,
    userName,
  );

  const targetRoom = useMemo(() => {
    if (!userId.trim()) return "";
    if (isPending) return "";
    if (isError) return fallbackRoom.trim();
    if (data) return (data.roomId?.trim() || fallbackRoom).trim();
    return fallbackRoom.trim();
  }, [userId, isPending, isError, data, fallbackRoom]);

  if (!userId.trim()) {
    return (
      <div className="p-4 text-sm text-muted-foreground">
        Preparing support chat...
      </div>
    );
  }

  if (!targetRoom) {
    return (
      <div className="p-4 text-sm text-muted-foreground">
        Preparing support chat...
      </div>
    );
  }

  return (
    <Navigate
      to={orgHref(`messages/${encodeURIComponent(targetRoom)}`)}
      replace
    />
  );
}
