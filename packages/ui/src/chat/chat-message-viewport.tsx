import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ArrowDown } from "lucide-react";
import { Button } from "../components/ui/button";
import { Skeleton } from "../components/ui/skeleton";
import { cn } from "../lib/utils";
import { useChatStore } from "./chat-store";
import { useChatActions } from "./use-chat-actions";
import { useChatInfiniteScroll } from "./use-chat-infinite-scroll";
import { scrollChatToBottom } from "./chat-scroll";
import { chatMessagesShareSender } from "./chat-identity";
import { ChatMessageRow } from "./chat-message-row";
import type { ChatMessage } from "./chat.types";

export type ChatMessageViewportProps = {
  roomId: string;
  currentUserId: number;
  currentUserAuthServerUserId?: string | null;
  isViewerAdmin?: boolean;
  /** Server history (newest page first or mixed); replaced into the store when present. */
  historyMessages?: ChatMessage[];
  isLoadingInitial?: boolean;
  isErrorInitial?: boolean;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  onLoadOlder?: () => void;
  onEditMessage?: (messageId: number, newMessage: string, senderId: number) => void;
  onDeleteMessage?: (messageId: number, senderId: number) => void;
  className?: string;
  emptyContent?: ReactNode;
  /** Optional structured-message renderer (see ChatMessageRow.renderCard). */
  renderCard?: (message: ChatMessage) => ReactNode | null;
};

export function ChatMessageViewport({
  roomId,
  currentUserId,
  currentUserAuthServerUserId,
  isViewerAdmin,
  historyMessages,
  isLoadingInitial,
  isErrorInitial,
  hasNextPage,
  isFetchingNextPage,
  onLoadOlder,
  onEditMessage,
  onDeleteMessage,
  className,
  emptyContent,
  renderCard,
}: ChatMessageViewportProps) {
  const messages = useChatStore((s) => s.messages);
  const setMessages = useChatStore((s) => s.setMessages);
  const updateMessage = useChatStore((s) => s.updateMessage);
  const removeMessage = useChatStore((s) => s.removeMessage);

  const scrollRef = useRef<HTMLDivElement>(null);
  const loaderRef = useRef<HTMLDivElement>(null);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const prevHeight = useRef(0);

  const historyKey = useMemo(() => {
    if (!historyMessages?.length) return "";
    return historyMessages.map((m) => m.messageId).join(",");
  }, [historyMessages]);

  useEffect(() => {
    if (historyMessages?.length) {
      setMessages(historyMessages);
    }
  }, [historyKey, historyMessages, setMessages]);

  const loadOlderMessages = useCallback(() => {
    if (scrollRef.current) {
      prevHeight.current = scrollRef.current.scrollHeight;
    }
    onLoadOlder?.();
  }, [onLoadOlder]);

  useChatInfiniteScroll({
    loaderRef,
    rootRef: scrollRef,
    observeKey: `${roomId}-${Boolean(isLoadingInitial)}`,
    hasNextPage,
    isFetchingNextPage: Boolean(isFetchingNextPage),
    fetchNextPage: loadOlderMessages,
  });

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !prevHeight.current) return;

    const newHeight = el.scrollHeight;
    el.scrollTop += newHeight - prevHeight.current;
    prevHeight.current = 0;
  }, [messages.length]);

  useEffect(() => {
    if (isFetchingNextPage) return;
    if (prevHeight.current === 0) return;

    const id = window.setTimeout(() => {
      if (prevHeight.current > 0) prevHeight.current = 0;
    }, 0);

    return () => clearTimeout(id);
  }, [isFetchingNextPage, messages.length]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const handleScroll = () => {
      const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
      setShowScrollDown(distance > 400);
    };

    handleScroll();
    el.addEventListener("scroll", handleScroll, { passive: true });

    return () => el.removeEventListener("scroll", handleScroll);
  }, []);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (prevHeight.current > 0) return;
    scrollChatToBottom(el, "smooth");
  }, [messages]);

  const { handleDelete, handleEdit } = useChatActions(
    updateMessage,
    removeMessage,
    onEditMessage,
    onDeleteMessage,
  );

  if (isLoadingInitial && messages.length === 0) {
    return (
      <div className={cn("flex h-full flex-col gap-2 p-4", className)}>
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="ml-auto h-10 w-1/2" />
        <Skeleton className="h-10 w-3/5" />
      </div>
    );
  }

  if (isErrorInitial && messages.length === 0) {
    return (
      <div className={cn("flex h-full items-center justify-center p-4 text-sm text-destructive", className)}>
        Failed to load messages.
      </div>
    );
  }

  return (
    <div className={cn("relative h-full min-h-0", className)}>
      <div
        ref={scrollRef}
        className="flex h-full flex-col overflow-y-auto px-4 pt-2 pb-6"
      >
        <div ref={loaderRef} className="flex h-10 justify-center text-xs text-muted-foreground">
          {isFetchingNextPage ? <span>Loading…</span> : null}
          {!hasNextPage && messages.length > 0 ? <span>Start of conversation</span> : null}
        </div>

        {messages.length === 0 ? (
          <div className="flex flex-1 items-center justify-center px-2">
            {emptyContent ?? (
              <p className="text-sm text-muted-foreground">No messages yet. Say hi!</p>
            )}
          </div>
        ) : (
          messages.map((msg, index) => {
            const isShowAvatar =
              index === 0 || !chatMessagesShareSender(messages[index - 1]!, msg);
            return (
              <ChatMessageRow
                key={msg.messageId}
                message={msg}
                currentUserId={currentUserId}
                currentUserAuthServerUserId={currentUserAuthServerUserId}
                isViewerAdmin={isViewerAdmin}
                isShowAvatar={isShowAvatar}
                onDelete={handleDelete}
                onEdit={handleEdit}
                renderCard={renderCard}
              />
            );
          })
        )}
      </div>

      {showScrollDown ? (
        <Button
          type="button"
          size="icon"
          variant="default"
          className="absolute bottom-4 left-1/2 size-10 -translate-x-1/2 rounded-full shadow-md"
          onClick={() => scrollChatToBottom(scrollRef.current, "smooth")}
        >
          <ArrowDown className="size-4" />
        </Button>
      ) : null}
    </div>
  );
}
