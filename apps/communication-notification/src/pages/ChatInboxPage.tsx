import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ChatConversationList, ChatSplitView } from "@repo/ui";
import { MOCK_ADMIN_CHAT_CONVERSATIONS } from "@communication-notification/data/mock-admin-chats";

export function ChatInboxPage() {
  const navigate = useNavigate();

  const items = useMemo(() => MOCK_ADMIN_CHAT_CONVERSATIONS, []);

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Operator inbox — mock conversations until the chat API is wired.
      </p>

      <ChatSplitView
        sidebar={
          <div className="flex h-full min-h-[70vh] flex-col">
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
          <div className="flex h-full min-h-[70vh] items-center justify-center p-6 text-center text-sm text-muted-foreground">
            Select a conversation to open the thread.
          </div>
        }
      />
    </div>
  );
}
