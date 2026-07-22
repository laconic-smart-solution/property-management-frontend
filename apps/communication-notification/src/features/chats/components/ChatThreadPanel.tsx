import type { ReactNode } from "react";
import { websocketServerURL } from "@repo/config/public-env";
import { readSessionFromCookies } from "@repo/auth-shared";
import { usePermissionAuthorization } from "@repo/admin-access";
import {
  buildChatWebSocketUrl,
  ChatComposer,
  ChatMessageViewport,
  useChatRoomReset,
  useChatSocket,
  type ChatMessageSendPayload,
} from "@repo/ui";
import { COMM_PERM } from "@communication-notification/lib/comm-permission-codes";
import { useSupportChatMessages } from "@communication-notification/shared/queries/comm-support-chat.query";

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

type Props = {
  roomId: string;
  title?: string;
  subtitle?: string;
  /** Optional header leading control (e.g. clear selection). */
  headerLeading?: ReactNode;
};

/** Active chat thread pane — used inside the inbox split view (no route change). */
export function ChatThreadPanel({
  roomId,
  title,
  subtitle,
  headerLeading,
}: Props) {
  const { hasPermission, hasSomePermission, isLoading: permLoading } =
    usePermissionAuthorization();
  const canViewThread =
    !permLoading &&
    hasSomePermission([COMM_PERM.viewChatThread, COMM_PERM.viewChats]);
  const canLoadMessages =
    !permLoading && hasPermission(COMM_PERM.supportMessageList);
  const canSendMessages =
    !permLoading && hasPermission(COMM_PERM.supportMessageSend);
  const canEditMessages =
    !permLoading && hasPermission(COMM_PERM.supportMessageEdit);
  const canDeleteMessages =
    !permLoading && hasPermission(COMM_PERM.supportMessageDelete);

  const session = readSessionFromCookies();
  const currentUserId = userIdToNumeric(session?.user.id);

  useChatRoomReset(roomId);

  const wsUrl =
    websocketServerURL.trim() && roomId && canViewThread && !permLoading
      ? buildChatWebSocketUrl(websocketServerURL, roomId)
      : null;

  const { send } = useChatSocket({
    url: wsUrl,
    enabled: Boolean(wsUrl),
  });

  const {
    data: historyMessages,
    isLoading: isLoadingMessages,
    isError: isErrorMessages,
  } = useSupportChatMessages(roomId, {
    enabled: Boolean(
      roomId && canLoadMessages && canViewThread && !permLoading,
    ),
  });

  const sendPayload = (dataPayload: ChatMessageSendPayload) => {
    if (!canSendMessages) return;
    send({
      ...dataPayload,
      senderId: currentUserId,
      senderAuthServerUserId: session?.user.id,
      name: session?.user.name,
      isAdmin: true,
    });
  };

  const handleEdit = (
    messageId: number,
    newMessage: string,
    senderId: number,
  ) => {
    if (!canEditMessages) return;
    send({
      messageId,
      message: newMessage,
      senderId: senderId || currentUserId,
      senderAuthServerUserId: session?.user.id,
      name: session?.user.name,
      status: "EDITED",
      file: null,
      event: null,
      isAdmin: true,
    });
  };

  const handleDelete = (messageId: number, senderId: number) => {
    if (!canDeleteMessages) return;
    send({
      messageId,
      status: "DELETED",
      senderId: senderId || currentUserId,
      senderAuthServerUserId: session?.user.id,
      name: session?.user.name,
      isAdmin: true,
    });
  };

  if (permLoading) {
    return (
      <div className="flex h-full min-h-0 items-center justify-center p-6 text-sm text-muted-foreground">
        Checking access…
      </div>
    );
  }

  if (!canViewThread || !canLoadMessages) {
    return (
      <div className="flex h-full min-h-0 flex-col items-center justify-center gap-2 p-6 text-center text-sm text-muted-foreground">
        <p className="font-medium text-foreground">Cannot open conversation</p>
        <p className="text-xs">
          You need view access and List Support Chat Messages to read this
          thread.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col">
      <div className="flex shrink-0 items-center gap-3 border-b border-border px-4 py-3">
        {headerLeading}
        <div className="min-w-0">
          <p className="truncate font-semibold">{title ?? "Conversation"}</p>
          {subtitle ? (
            <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
          ) : null}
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
          className="h-full min-h-[min(560px,65vh)]"
          onEditMessage={canEditMessages ? handleEdit : undefined}
          onDeleteMessage={canDeleteMessages ? handleDelete : undefined}
        />
      </div>
      <ChatComposer
        currentUserId={currentUserId}
        sendMessage={sendPayload}
        disabled={!canSendMessages}
        className="border-t border-border"
      />
    </div>
  );
}
