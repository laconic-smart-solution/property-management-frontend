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
import { useCustomerSupportChatMessages } from "@customer-app/shared/queries/customer-support-chat.query";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";
import { customerOrganizationDisplayName } from "@customer-app/shared/lib/customer-org-brand";

function userIdToNumeric(userId: string | undefined): number {
  if (!userId) return 0;
  const asNumber = Number(userId);
  if (Number.isFinite(asNumber) && asNumber > 0) return asNumber;
  let hash = 0;
  for (let i = 0; i < userId.length; i += 1) {
    hash = (hash * 31 + userId.charCodeAt(i)) >>> 0;
  }
  return hash || 1;
}

export function ChatThreadPage() {
  const { orgHref, organization, organizationCode } = useCustomerOrganization();
  const orgBrandName = customerOrganizationDisplayName(
    organization,
    organizationCode,
  );
  const { conversationId } = useParams();
  const roomId = conversationId?.trim() ?? "";
  const session = useAuthSession();
  const currentUserId = userIdToNumeric(session?.user.id);

  useChatRoomReset(roomId);

  const wsUrl =
    websocketServerURL.trim() && roomId
      ? buildChatWebSocketUrl(websocketServerURL, roomId)
      : null;

  const { send } = useChatSocket({
    url: wsUrl,
    enabled: Boolean(roomId),
  });
  const {
    data: historyMessages,
    isLoading: isLoadingMessages,
    isError: isErrorMessages,
  } = useCustomerSupportChatMessages(roomId, { enabled: Boolean(roomId) });

  const sendText = (data: ChatMessageSendPayload) => {
    send({
      ...data,
      senderId: currentUserId,
      senderAuthServerUserId: session?.user.id,
      name: session?.user.name,
      isAdmin: false,
    });
  };

  const handleEdit = (
    messageId: number,
    newMessage: string,
    senderId: number,
  ) => {
    send({
      messageId,
      message: newMessage,
      senderId: senderId || currentUserId,
      senderAuthServerUserId: session?.user.id,
      name: session?.user.name,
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
      senderId: senderId || currentUserId,
      senderAuthServerUserId: session?.user.id,
      name: session?.user.name,
      isAdmin: false,
    });
  };

  return (
    <div className="flex min-h-[70vh] min-w-0 flex-col rounded-2xl border border-border bg-card">
      <div className="flex shrink-0 items-center gap-3 border-b border-border px-4 py-3">
        <Button asChild variant="ghost" size="icon" className="shrink-0">
          <Link to={orgHref("dashboard")} aria-label="Back">
            <ArrowLeft className="size-5" />
          </Link>
        </Button>
        <div className="min-w-0">
          <p
            className="truncate font-semibold text-foreground"
            title={`${orgBrandName} Property support`}
          >
            {orgBrandName} Property support
          </p>
          <p className="truncate text-xs text-muted-foreground">
            Chat with your admin team
          </p>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">
        <ChatMessageViewport
          roomId={roomId}
          currentUserId={currentUserId}
          currentUserAuthServerUserId={session?.user.id}
          historyMessages={historyMessages}
          isLoadingInitial={isLoadingMessages}
          isErrorInitial={isErrorMessages}
          className="h-[min(560px,65vh)]"
          onEditMessage={handleEdit}
          onDeleteMessage={handleDelete}
        />
      </div>

      <ChatComposer
        currentUserId={currentUserId}
        sendMessage={sendText}
        className="border-t border-border"
      />
    </div>
  );
}
