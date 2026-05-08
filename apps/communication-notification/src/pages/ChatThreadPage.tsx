import { useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { usePermissionAuthorization } from "@repo/admin-access";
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
import { COMM_PERM } from "@communication-notification/lib/comm-permission-codes";
import {
  useSupportChatConversationsPage,
  useSupportChatMessages,
} from "@communication-notification/shared/queries/comm-support-chat.query";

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
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const roomId = conversationId?.trim() ?? "";

  const { hasPermission, hasSomePermission, isLoading: permLoading } =
    usePermissionAuthorization();
  const canListSidebar =
    !permLoading &&
    hasSomePermission([COMM_PERM.viewChats, COMM_PERM.supportConversationList]);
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

  const { data } = useSupportChatConversationsPage({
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

  const activeSummary = items.find((i) => i.id === roomId);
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
      <p className="text-sm text-muted-foreground">Checking access…</p>
    );
  }

  const canOpenThread =
    Boolean(roomId) && canViewThread && canLoadMessages && !permLoading;

  if (!canOpenThread && roomId) {
    return (
      <div className="rounded-lg border border-border bg-muted/30 px-4 py-10 text-center text-sm text-muted-foreground">
        <p className="font-medium text-foreground">Cannot open conversation</p>
        <p className="mt-2 text-xs">
          You need view access and List Support Chat Messages to read this
          thread.
        </p>
        <Button asChild variant="outline" className="mt-4">
          <Link to="/communications/chats">Back to chats</Link>
        </Button>
      </div>
    );
  }

  return (
    <ChatSplitView
      className="h-full"
      sidebar={
        canListSidebar ? (
          <div className="hidden h-full min-h-0 flex-col md:flex">
            <div className="border-b border-border px-4 py-3">
              <p className="text-sm font-medium">Conversations</p>
            </div>
            <ChatConversationList
              className="min-h-0 flex-1"
              items={items}
              activeId={roomId}
              onSelect={(id) =>
                navigate(`/communications/chats/${encodeURIComponent(id)}`)
              }
            />
          </div>
        ) : (
          <div className="hidden shrink-0 md:block md:w-0 md:overflow-hidden" />
        )
      }
      main={
        <div className="flex h-full min-h-0 min-w-0 flex-col">
          <div className="flex shrink-0 items-center gap-3 border-b border-border px-4 py-3">
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="shrink-0 md:hidden"
            >
              <Link to="/communications/chats" aria-label="All chats">
                <ArrowLeft className="size-5" />
              </Link>
            </Button>
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="hidden shrink-0 md:inline-flex"
            >
              <Link to="/communications/chats" aria-label="Back to list">
                <ArrowLeft className="size-5" />
              </Link>
            </Button>
            <div className="min-w-0">
              <p className="truncate font-semibold">
                {activeSummary?.title ?? "Conversation"}
              </p>
              {activeSummary?.subtitle ? (
                <p className="truncate text-xs text-muted-foreground">
                  {activeSummary.subtitle}
                </p>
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
              className="h-[min(560px,65vh)]"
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
      }
    />
  );
}
