import { useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { websocketServerURL } from "@repo/config/public-env";
import {
  buildChatWebSocketUrl,
  Button,
  ChatComposer,
  ChatConversationList,
  ChatMessageViewport,
  ChatSplitView,
  useChatRoomReset,
  useChatSocket,
  type ChatMessageSendPayload,
} from "@repo/ui";
import { readSessionFromCookies } from "@repo/auth-shared";
import { MOCK_ADMIN_CHAT_CONVERSATIONS } from "@communication-notification/data/mock-admin-chats";

export function ChatThreadPage() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const roomId = conversationId?.trim() ?? "";

  const session = readSessionFromCookies();
  const currentUserId = Number(session?.user.id) || 0;

  useChatRoomReset(roomId);

  const wsUrl =
    websocketServerURL.trim() && roomId ? buildChatWebSocketUrl(websocketServerURL, roomId) : null;

  const { send } = useChatSocket({
    url: wsUrl,
    enabled: Boolean(roomId),
  });

  const items = useMemo(() => MOCK_ADMIN_CHAT_CONVERSATIONS, []);

  const activeSummary = items.find((i) => i.id === roomId);

  const sendPayload = (data: ChatMessageSendPayload) => {
    send({
      ...data,
      isAdmin: true,
    });
  };

  const handleEdit = (messageId: number, newMessage: string, senderId: number) => {
    send({
      messageId,
      message: newMessage,
      senderId,
      status: "EDITED",
      file: null,
      event: null,
      isAdmin: true,
    });
  };

  const handleDelete = (messageId: number, senderId: number) => {
    send({
      messageId,
      status: "DELETED",
      senderId,
      isAdmin: true,
    });
  };

  return (
    <ChatSplitView
      sidebar={
        <div className="hidden h-full min-h-[70vh] flex-col md:flex">
          <div className="border-b border-border px-4 py-3">
            <p className="text-sm font-medium">Conversations</p>
          </div>
          <ChatConversationList
            className="min-h-0 flex-1"
            items={items}
            activeId={roomId}
            onSelect={(id) => navigate(`/communications/chats/${encodeURIComponent(id)}`)}
          />
        </div>
      }
      main={
        <div className="flex min-h-[70vh] min-w-0 flex-col">
          <div className="flex shrink-0 items-center gap-3 border-b border-border px-4 py-3">
            <Button asChild variant="ghost" size="icon" className="shrink-0 md:hidden">
              <Link to="/communications/chats" aria-label="All chats">
                <ArrowLeft className="size-5" />
              </Link>
            </Button>
            <Button asChild variant="ghost" size="icon" className="hidden shrink-0 md:inline-flex">
              <Link to="/communications/chats" aria-label="Back to list">
                <ArrowLeft className="size-5" />
              </Link>
            </Button>
            <div className="min-w-0">
              <p className="truncate font-semibold">{activeSummary?.title ?? "Conversation"}</p>
              {activeSummary?.subtitle ? (
                <p className="truncate text-xs text-muted-foreground">{activeSummary.subtitle}</p>
              ) : null}
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-hidden">
            <ChatMessageViewport
              roomId={roomId}
              currentUserId={currentUserId}
              className="h-[min(560px,60vh)]"
              onEditMessage={handleEdit}
              onDeleteMessage={handleDelete}
            />
          </div>
          <ChatComposer
            currentUserId={currentUserId}
            sendMessage={sendPayload}
            className="border-t border-border"
          />
        </div>
      }
    />
  );
}
