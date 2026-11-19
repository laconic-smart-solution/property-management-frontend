import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, MessageSquare } from "lucide-react";
import {
  Button,
  ChatConversationList,
  ChatSplitView,
  cn,
  type ChatConversationSummary,
} from "@repo/ui";
import { appHref } from "@customer-app/shared/lib/app-href";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { resolveAuthServerUserId } from "@customer-app/shared/lib/customer-auth-server-user-id";
import { customerGreetingName, toCustomerUserView } from "@customer-app/shared/lib/customer-user";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";
import {
  useCustomerSupportRoomResolve,
  useMyConversations,
} from "@customer-app/shared/queries/customer-support-chat.query";
import { CustomerSupportChatPanel } from "@customer-app/features/messaging/components/CustomerSupportChatPanel";
import { RequestServiceFromChatDialog } from "@customer-app/features/messaging/components/RequestServiceFromChatDialog";

/** Below `md` we show one pane at a time (list or thread); ChatSplitView has no single-pane mode. */
function useIsDesktopViewport(): boolean {
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches,
  );
  useEffect(() => {
    const mql = window.matchMedia("(min-width: 768px)");
    const onChange = () => setIsDesktop(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  return isDesktop;
}

function conversationInitials(name: string): string {
  return name.slice(0, 2).toUpperCase() || "PS";
}

export function MessagesPage() {
  const { conversationId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isDesktop = useIsDesktopViewport();

  const session = useAuthSession();
  // The backend keys rooms/users by the SSO subject, not the local numeric `session.user.id`.
  const userId = resolveAuthServerUserId(session);
  const userName = session?.user.name?.trim() || "";
  const greetName = customerGreetingName(toCustomerUserView(session));

  const [requestServiceOpen, setRequestServiceOpen] = useState(false);

  const requestedOrgRaw = searchParams.get("org");
  const requestedOrgId =
    requestedOrgRaw && Number.isFinite(Number(requestedOrgRaw)) ? Number(requestedOrgRaw) : undefined;
  const deepLinkRoomId = conversationId?.trim() || "";

  const conversationsQuery = useMyConversations(userId);
  const conversations = conversationsQuery.data ?? [];

  // ?org=<id> (from a unit-detail "Chat" button): resolve/create that organization's room, then
  // normalize the URL to messages/:roomId so refresh and back/forward work like a normal deep link.
  const orgRoomResolve = useCustomerSupportRoomResolve(
    userId,
    userName,
    deepLinkRoomId ? undefined : requestedOrgId,
  );
  useEffect(() => {
    if (deepLinkRoomId || requestedOrgId == null) return;
    const roomId = orgRoomResolve.data?.roomId;
    if (!roomId) return;
    // Creating/resolving the room doesn't touch the "mine" list cache, so the sidebar (and this
    // room's organization name/id, which the header and Request-a-service button depend on) would
    // otherwise stay stale until something else happens to refetch it.
    void queryClient.invalidateQueries({ queryKey: customerKeys.supportChats.mine(userId) });
    navigate(appHref(`messages/${encodeURIComponent(roomId)}`), { replace: true });
  }, [deepLinkRoomId, requestedOrgId, orgRoomResolve.data?.roomId, navigate, queryClient, userId]);

  const resolvingOrgRoom = !deepLinkRoomId && requestedOrgId != null;
  const activeRoomId =
    deepLinkRoomId || (resolvingOrgRoom ? "" : (conversations[0]?.roomId ?? ""));
  const activeConversation = conversations.find((c) => c.roomId === activeRoomId);

  const items: ChatConversationSummary[] = conversations.map((c) => ({
    id: c.roomId,
    title: c.organizationName ?? "Property support",
    subtitle: c.status === "CLOSED" ? "Closed" : undefined,
    lastMessagePreview: c.lastMessagePreview ?? undefined,
    unreadCount: c.unreadForCustomer ?? 0,
  }));

  const selectConversation = (roomId: string) => {
    navigate(appHref(`messages/${encodeURIComponent(roomId)}`));
  };

  if (!userId.trim()) {
    return <div className="p-4 text-sm text-muted-foreground">Preparing your messages…</div>;
  }

  const list = (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 px-4 py-4">
        <h1 className="text-lg font-semibold tracking-tight">Messages</h1>
        <p className="mt-0.5 text-xs text-muted-foreground">One chat per property</p>
      </div>
      {conversationsQuery.isPending ? (
        <p className="px-4 text-sm text-muted-foreground">Loading…</p>
      ) : items.length === 0 ? (
        <p className="px-4 text-sm leading-relaxed text-muted-foreground">
          No conversations yet. Open a booking or rental and tap Chat to start one.
        </p>
      ) : (
        <ChatConversationList items={items} activeId={activeRoomId || null} onSelect={selectConversation} />
      )}
    </div>
  );

  const thread = activeRoomId ? (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex shrink-0 items-center gap-3 border-b border-border px-4 py-3 sm:px-5">
        {!isDesktop ? (
          <button
            type="button"
            className="-ml-1 flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent"
            onClick={() => navigate(appHref("messages"))}
            aria-label="Back to conversations"
          >
            <ArrowLeft className="size-4" aria-hidden />
          </button>
        ) : null}
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
          {conversationInitials(activeConversation?.organizationName ?? "PS")}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-foreground">
            {activeConversation?.organizationName ?? "Property support"}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            Official team · typically replies during business hours
          </p>
        </div>
        {activeConversation?.organizationId != null ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="shrink-0"
            onClick={() => setRequestServiceOpen(true)}
          >
            Request a service
          </Button>
        ) : null}
      </header>

      <CustomerSupportChatPanel
        roomId={activeRoomId}
        className="flex min-h-0 flex-1 flex-col"
        greetingName={greetName}
      />

      {activeConversation?.organizationId != null ? (
        <RequestServiceFromChatDialog
          open={requestServiceOpen}
          onOpenChange={setRequestServiceOpen}
          organizationId={activeConversation.organizationId}
          organizationName={activeConversation.organizationName ?? "this property"}
        />
      ) : null}
    </div>
  ) : (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
      <MessageSquare className="size-8 text-muted-foreground" aria-hidden />
      <p className="text-sm text-muted-foreground">
        {resolvingOrgRoom ? "Opening chat…" : "Select a conversation"}
      </p>
    </div>
  );

  if (isDesktop) {
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden border-t border-border bg-background p-4">
        <ChatSplitView className={cn("flex-1")} sidebar={list} main={thread} />
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden border-t border-border bg-background">
      {activeRoomId ? thread : list}
    </div>
  );
}
