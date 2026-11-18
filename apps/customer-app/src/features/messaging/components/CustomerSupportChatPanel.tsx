import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Calendar, CircleHelp, CreditCard, FileText, MessageSquare } from "lucide-react";
import { websocketServerURL } from "@repo/config/public-env";
import {
  buildChatWebSocketUrl,
  ChatComposer,
  ChatMessageViewport,
  cn,
  parseServiceRequestCard,
  ServiceRequestCard,
  useChatRoomReset,
  useChatSocket,
  useChatStore,
  type ChatMessage,
  type ChatMessageSendPayload,
  type ServiceRequestCurrentState,
} from "@repo/ui";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { resolveAuthServerUserId } from "@customer-app/shared/lib/customer-auth-server-user-id";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";
import { useCustomerSupportChatMessages } from "@customer-app/shared/queries/customer-support-chat.query";
import { customerSupportChatService } from "@customer-app/shared/services/customer-support-chat.service";
import {
  useAcceptServiceRequest,
  useCancelServiceRequest,
  useMyServiceRequests,
} from "@customer-app/shared/queries/customer-service-request.query";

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

const QUICK_REPLIES = [
  { label: "I need help with a booking", icon: Calendar },
  { label: "Question about an invoice", icon: CreditCard },
  { label: "Ask about my lease", icon: FileText },
  { label: "Something else", icon: CircleHelp },
] as const;

type CustomerSupportChatPanelProps = {
  roomId: string;
  className?: string;
  greetingName?: string | null;
  emptyContent?: React.ReactNode;
};

export function CustomerSupportChatPanel({
  roomId,
  className,
  greetingName,
  emptyContent,
}: CustomerSupportChatPanelProps) {
  const session = useAuthSession();
  const currentUserId = userIdToNumeric(session?.user.id);
  // The backend keys rooms/users by the SSO subject, not the local numeric `session.user.id`.
  const authServerUserId = resolveAuthServerUserId(session);

  const myRequests = useMyServiceRequests();
  const acceptRequest = useAcceptServiceRequest();
  const cancelRequest = useCancelServiceRequest();
  const requestStateById = new Map<number, ServiceRequestCurrentState>(
    (myRequests.data ?? []).map((r) => [
      r.id,
      { status: r.status, currentOfferId: r.currentOfferId, paid: r.paid },
    ]),
  );
  const serviceRequestBusy = acceptRequest.isPending || cancelRequest.isPending;

  const renderServiceRequestCard = (message: ChatMessage) => {
    const card = parseServiceRequestCard(message);
    if (!card) return null;
    return (
      <ServiceRequestCard
        card={card}
        current={requestStateById.get(card.requestId)}
        viewer="CUSTOMER"
        busy={serviceRequestBusy}
        onAccept={(id) => acceptRequest.mutate(id)}
        onCancel={(id) => cancelRequest.mutate(id)}
      />
    );
  };

  useChatRoomReset(roomId);

  const addMessage = useChatStore((s) => s.addMessage);
  const replaceMessage = useChatStore((s) => s.replaceMessage);
  const queryClient = useQueryClient();

  const wsUrl =
    websocketServerURL.trim() && roomId
      ? buildChatWebSocketUrl(websocketServerURL, roomId)
      : null;

  const onChatRoomUpdated = useCallback(() => {
    // A new message can be a service-request card (offer sent, cancelled, etc.); without this,
    // a card still showing an older status (and its action buttons) would keep showing them
    // until something else happened to refetch the list.
    void queryClient.invalidateQueries({ queryKey: customerKeys.serviceRequests.all() });
  }, [queryClient]);

  const { send, isConnected } = useChatSocket({
    url: wsUrl,
    enabled: Boolean(roomId),
    onChatRoomUpdated,
  });
  const {
    data: historyMessages,
    isLoading: isLoadingMessages,
    isError: isErrorMessages,
  } = useCustomerSupportChatMessages(roomId, { enabled: Boolean(roomId) });

  const sendText = async (data: ChatMessageSendPayload) => {
    const tempId = -Date.now();
    const optimisticMessage: ChatMessage = {
      messageId: tempId,
      message: data.message,
      file: data.file ?? null,
      createdAt: new Date().toISOString(),
      status: "SENT",
      event: null,
      senderAuthServerUserId: authServerUserId,
      sender: {
        senderId: currentUserId,
        isAdmin: false,
        name: session?.user.name?.trim() || "You",
        profileUrl: "",
      },
    };
    addMessage(optimisticMessage);

    const payload = {
      ...data,
      senderId: currentUserId,
      senderAuthServerUserId: authServerUserId,
      name: session?.user.name,
      isAdmin: false,
    };

    const sent = send(payload);
    if (!sent || !isConnected) {
      try {
        const confirmed = await customerSupportChatService.sendMessage({
          roomId,
          senderAuthServerUserId: authServerUserId || "",
          senderName: session?.user.name || "Customer",
          senderRole: "CUSTOMER",
          message: data.message,
        });
        replaceMessage(tempId, confirmed);
      } catch (err) {
        console.error("Failed to send chat message via REST fallback:", err);
      }
    }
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
      senderAuthServerUserId: authServerUserId,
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
      senderAuthServerUserId: authServerUserId,
      name: session?.user.name,
      isAdmin: false,
    });
  };

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", className)}>
      <div className="min-h-0 flex-1">
        <ChatMessageViewport
          roomId={roomId}
          currentUserId={currentUserId}
          currentUserAuthServerUserId={authServerUserId}
          isViewerAdmin={false}
          historyMessages={historyMessages}
          isLoadingInitial={isLoadingMessages}
          isErrorInitial={isErrorMessages}
          className="h-full"
          onEditMessage={handleEdit}
          onDeleteMessage={handleDelete}
          renderCard={renderServiceRequestCard}
          emptyContent={
            emptyContent ?? (
              <div className="mx-auto max-w-md space-y-4 px-2 py-6 text-center">
                <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <MessageSquare className="size-6" aria-hidden />
                </span>
                <div>
                  <p className="text-base font-semibold text-foreground">
                    {greetingName
                      ? `Hi ${greetingName}, how can we help?`
                      : "How can we help?"}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    Message the property team about bookings, invoices, leases, or your
                    unit. Someone will reply here.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  {QUICK_REPLIES.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                      onClick={() =>
                        void sendText({
                          message: s.label,
                          senderId: currentUserId,
                          status: "SENT",
                        })
                      }
                    >
                      <s.icon className="size-3.5 text-muted-foreground" aria-hidden />
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            )
          }
        />
      </div>
      <ChatComposer
        currentUserId={currentUserId}
        sendMessage={sendText}
        variant="pill"
        placeholder="Reply to Property support…"
        className="border-t border-border bg-background px-4 py-3 md:px-5"
      />
    </div>
  );
}
