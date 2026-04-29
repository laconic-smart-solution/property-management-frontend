import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ChatConversationList, ChatSplitView } from "@repo/ui";
import { useSupportChatConversationsPage } from "@communication-notification/shared/queries/comm-support-chat.query";

export function ChatInboxPage() {
  const navigate = useNavigate();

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
              onSelect={(id) => navigate(`/communications/chats/${encodeURIComponent(id)}`)}
            />
          </div>
        }
        main={
          <div className="flex h-full min-h-0 items-center justify-center p-6 text-center text-sm text-muted-foreground">
            {isLoading ? "Loading conversations..." : "Select a conversation to open the thread."}
          </div>
        }
      />
    </div>
  );
}
