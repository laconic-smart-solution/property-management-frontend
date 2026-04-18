import type { ReactNode } from "react";
import { cn } from "../lib/utils";

export type ChatSplitViewProps = {
  sidebar: ReactNode;
  main: ReactNode;
  className?: string;
};

/** Admin / operator layout: conversation list + thread. */
export function ChatSplitView({ sidebar, main, className }: ChatSplitViewProps) {
  return (
    <div
      className={cn(
        "grid min-h-[70vh] gap-0 overflow-hidden rounded-2xl border border-border bg-card md:grid-cols-[minmax(0,340px)_1fr]",
        className,
      )}
    >
      <aside className="flex min-h-0 flex-col overflow-hidden border-b border-border md:border-b-0 md:border-r">
        {sidebar}
      </aside>
      <section className="flex min-h-0 min-w-0 flex-col overflow-hidden">{main}</section>
    </div>
  );
}
