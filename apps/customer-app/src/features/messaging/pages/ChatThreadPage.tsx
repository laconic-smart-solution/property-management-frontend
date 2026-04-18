import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { websocketServerURL } from "@repo/config/public-env";
import {
  buildChatWebSocketUrl,
  Button,
  ChatComposer,
  ChatMessageViewport,
  useChatRoomReset,
  useChatSocket,
  type ChatMessageSendPayload,
} from "@repo/ui";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";

export function ChatThreadPage() {
  const { conversationId } = useParams();
  const roomId = conversationId?.trim() ?? "";
  const session = useAuthSession();
  const currentUserId = Number(session?.user.id) || 0;

  useChatRoomReset(roomId);

  const wsUrl =
    websocketServerURL.trim() && roomId ? buildChatWebSocketUrl(websocketServerURL, roomId) : null;

  const { send } = useChatSocket({
    url: wsUrl,
    enabled: Boolean(roomId),
  });

  const sendText = (data: ChatMessageSendPayload) => {
    send({
      ...data,
      isAdmin: false,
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
      isAdmin: false,
    });
  };

  const handleDelete = (messageId: number, senderId: number) => {
    send({
      messageId,
      status: "DELETED",
      senderId,
      isAdmin: false,
    });
  };

  return (
    <div className="flex min-h-[70vh] min-w-0 flex-col rounded-2xl border border-border bg-card">
      <div className="flex shrink-0 items-center gap-3 border-b border-border px-4 py-3">
        <Button asChild variant="ghost" size="icon" className="shrink-0">
          <Link to="/messages" aria-label="Back">
            <ArrowLeft className="size-5" />
          </Link>
        </Button>
        <div className="min-w-0">
          <p className="font-semibold">Property support</p>
          <p className="truncate text-xs text-muted-foreground">Chat with your admin team</p>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">
        <ChatMessageViewport
          roomId={roomId}
          currentUserId={currentUserId}
          className="h-[min(560px,65vh)]"
          onEditMessage={handleEdit}
          onDeleteMessage={handleDelete}
        />
      </div>

      <ChatComposer currentUserId={currentUserId} sendMessage={sendText} className="border-t border-border" />
    </div>
  );
}
