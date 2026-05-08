import { Navigate } from "react-router-dom";
import { usePermissionAuthorization } from "@repo/admin-access";
import { COMM_PERM } from "@communication-notification/lib/comm-permission-codes";

/**
 * Default `/communications` entry: first section the user may access.
 */
export function CommunicationHomeRedirect() {
  const { hasSomePermission, isLoading } = usePermissionAuthorization();

  if (isLoading) {
    return (
      <p className="text-sm text-muted-foreground">Checking access…</p>
    );
  }

  const canAnnouncements = hasSomePermission([
    COMM_PERM.viewAnnouncements,
    COMM_PERM.announcementPage,
  ]);
  const canChats = hasSomePermission([
    COMM_PERM.viewChats,
    COMM_PERM.supportConversationList,
  ]);

  if (canAnnouncements) {
    return <Navigate to="announcements" replace />;
  }
  if (canChats) {
    return <Navigate to="chats" replace />;
  }

  return (
    <div className="rounded-lg border border-border bg-muted/30 px-4 py-10 text-center text-sm text-muted-foreground">
      <p className="font-medium text-foreground">No communication permissions</p>
      <p className="mt-2">
        Ask an administrator for announcements or chat access in Roles → Module &
        permissions.
      </p>
    </div>
  );
}
