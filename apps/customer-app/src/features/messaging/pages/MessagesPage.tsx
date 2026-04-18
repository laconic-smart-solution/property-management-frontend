import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { customerSupportChatService } from "@customer-app/shared/services/customer-support-chat.service";

/** Customers have a single support thread with admin. Room id may come from env until the API exists. */
const DEFAULT_ROOM = import.meta.env.VITE_CUSTOMER_ADMIN_CHAT_ROOM_ID?.trim() || "support";

export function MessagesPage() {
  const session = useAuthSession();
  const userId = session?.user.id?.trim() || "";
  const userName = session?.user.name?.trim() || "";
  const [resolvedRoomId, setResolvedRoomId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!userId) {
      setResolvedRoomId(DEFAULT_ROOM);
      return;
    }

    void customerSupportChatService
      .resolveRoom({
        customerAuthServerUserId: userId,
        customerName: userName || undefined,
      })
      .then((room) => {
        if (!cancelled) {
          setResolvedRoomId(room.roomId || DEFAULT_ROOM);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setResolvedRoomId(DEFAULT_ROOM);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [userId, userName]);

  const targetRoom = useMemo(() => resolvedRoomId?.trim() || "", [resolvedRoomId]);

  if (!targetRoom) {
    return <div className="p-4 text-sm text-muted-foreground">Preparing support chat...</div>;
  }

  return <Navigate to={`/messages/${encodeURIComponent(targetRoom)}`} replace />;
}
