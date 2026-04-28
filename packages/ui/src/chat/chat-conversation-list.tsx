import { ChevronRight } from "lucide-react";
import { cn } from "../lib/utils";
import type { ChatConversationSummary } from "./chat.types";

export type ChatConversationListProps = {
  items: ChatConversationSummary[];
  activeId: string | null;
  onSelect: (id: string) => void;
  className?: string;
};

export function ChatConversationList({ items, activeId, onSelect, className }: ChatConversationListProps) {
  return (
    <ul className={cn("divide-y divide-border overflow-y-auto", className)}>
      {items.map((item) => {
        const active = activeId === item.id;
        const title = (item.title ?? "").trim();
        const initials =
          title.length > 0
            ? title
                .split(/\s+/)
                .filter(Boolean)
                .map((w) => w[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()
            : "?";
        return (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onSelect(item.id)}
              className={cn(
                "flex w-full gap-3 p-4 text-left transition-colors hover:bg-accent/50",
                active && "bg-accent/70",
              )}
            >
              <span className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/15 text-sm font-semibold text-primary">
                {item.avatarUrl ? (
                  <img src={item.avatarUrl} alt="" className="size-full object-cover" />
                ) : (
                  initials
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-medium">{title || "—"}</p>
                  {item.unreadCount != null && item.unreadCount > 0 ? (
                    <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground">
                      {item.unreadCount > 9 ? "9+" : item.unreadCount}
                    </span>
                  ) : null}
                </div>
                {item.lastMessagePreview ? (
                  <p className="truncate text-sm text-muted-foreground">{item.lastMessagePreview}</p>
                ) : item.subtitle ? (
                  <p className="truncate text-sm text-muted-foreground">{item.subtitle}</p>
                ) : null}
              </div>
              <ChevronRight className={cn("size-4 shrink-0 text-muted-foreground", active && "text-primary")} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
