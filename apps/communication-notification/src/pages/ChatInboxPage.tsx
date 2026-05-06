import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { usePermissionAuthorization } from "@repo/admin-access";
import { ChatConversationList, ChatSplitView } from "@repo/ui";
import { COMM_PERM } from "@communication-notification/lib/comm-permission-codes";
import { useSupportChatConversationsPage } from "@communication-notification/shared/queries/comm-support-chat.query";

export function ChatInboxPage() {
  const navigate = useNavigate();
  const { hasSomePermission, isLoading: permLoading } = usePermissionAuthorization();
  const canListConversations =
    !permLoading &&
    hasSomePermission([COMM_PERM.viewChats, COMM_PERM.supportConversationList]);

  const { data, isLoading } = useSupportChatConversationsPage({
    pageNumber: 1,
    pageSize: 50,
    sortBy: "lastMessageAt",
    sortOrder: "DESC",
    filter: {
      status: "OPEN",
    },
  });

  const items = useMemo(
    () =>
      (data ?? []).map((row) => ({
        id: row.roomId,
        title:
          row.customerName?.trim() ||
          row.customerAuthServerUserId?.trim() ||
          "Unknown customer",
        subtitle: [
          `Customer: ${
            row.customerName?.trim() ||
            row.customerAuthServerUserId?.trim() ||
            "—"
          }`,
          `Admin: ${
            row.adminName?.trim() || row.adminAuthServerUserId?.trim() || "—"
          }`,
        ].join(" · "),
        lastMessagePreview: row.lastMessagePreview || "",
        unreadCount: row.unreadForAdmin ?? 0,
      })),
    [data],
  );

  if (permLoading) {
    return (
      <p className="text-sm text-muted-foreground">Checking access…</p>
    );
  }

  if (!canListConversations) {
    return (
      <div className="rounded-lg border border-border bg-muted/30 px-4 py-10 text-center text-sm text-muted-foreground">
        <p className="font-medium text-foreground">No access to chats</p>
        <p className="mt-2 text-xs">
          You need View Chats or List Support Chat Conversations to open this
          tab.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Operator inbox for customer property-support conversations.
      </p>

      <ChatSplitView
        className="h-full"
        sidebar={
          <div className="flex h-full min-h-0 flex-col">
            <div className="border-b border-border px-4 py-3">
              <p className="text-sm font-medium">Conversations</p>
            </div>
            <ChatConversationList
              className="min-h-0 flex-1"
              items={items}
              activeId={null}
              onSelect={(id) =>
                navigate(`/communications/chats/${encodeURIComponent(id)}`)
              }
            />
          </div>
        }
        main={
          <div className="flex h-full min-h-0 items-center justify-center p-6 text-center text-sm text-muted-foreground">
            {isLoading
              ? "Loading conversations..."
              : "Select a conversation to open the thread."}
          </div>
        }
      />
    </div>
  );
}
