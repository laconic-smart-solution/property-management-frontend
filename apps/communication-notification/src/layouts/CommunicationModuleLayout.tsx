import { Megaphone, MessageSquare } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import { usePermissionAuthorization } from "@repo/admin-access";
import { cn } from "@communication-notification/lib/cn";
import { COMM_PERM } from "@communication-notification/lib/comm-permission-codes";
import { CommQueryProvider } from "@communication-notification/shared/providers/CommQueryProvider";

const MODULE_BASE = "/communications";

export function CommunicationModuleLayout() {
  const { hasSomePermission, isLoading } = usePermissionAuthorization();
  const canAnnouncements =
    !isLoading &&
    hasSomePermission([COMM_PERM.viewAnnouncements, COMM_PERM.announcementPage]);
  const canChats =
    !isLoading &&
    hasSomePermission([COMM_PERM.viewChats, COMM_PERM.supportConversationList]);
  return (
    <CommQueryProvider>
      <div className="flex min-h-[calc(100vh-9.5rem)] min-w-0 flex-col gap-6">
        <header className="space-y-1">
          <p className="text-sm text-muted-foreground">Module</p>
          <h1 className="text-2xl font-semibold tracking-tight">
            Communication &amp; notification
          </h1>
          <p className="text-sm text-muted-foreground">
            Broadcast announcements to audiences and handle tenant chat from one
            place.
          </p>
        </header>

        <nav
          aria-label="Communication sections"
          className="border-b border-border"
        >
          <div className="flex flex-wrap gap-x-6 w-full space-x-6 gap-y-2">
            {canAnnouncements ? (
            <NavLink
              to={`${MODULE_BASE}/announcements`}
              end
              className={({ isActive }) =>
                cn(
                  "inline-flex items-center gap-2 border-b-2 pb-3 text-sm font-medium transition-colors",
                  isActive
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )
              }
            >
              <Megaphone className="size-4 shrink-0" aria-hidden />
              Announcements
            </NavLink>
            ) : null}
            {canChats ? (
            <NavLink
              to={`${MODULE_BASE}/chats`}
              className={({ isActive }) =>
                cn(
                  "inline-flex items-center gap-2 border-b-2 pb-3 text-sm font-medium transition-colors",
                  isActive
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )
              }
            >
              <MessageSquare className="size-4 shrink-0" aria-hidden />
              Chats
            </NavLink>
            ) : null}
          </div>
        </nav>

        <div className="min-h-0 flex-1">
          <Outlet />
        </div>
      </div>
    </CommQueryProvider>
  );
}
