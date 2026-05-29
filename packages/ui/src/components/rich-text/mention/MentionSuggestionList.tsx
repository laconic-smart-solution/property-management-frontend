import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "../../../lib/utils";
import type { MentionSuggestionItem } from "./types";

/** Remove legacy injected CSS that used invalid `hsl(var(--popover))` (theme tokens are hex). */
export function removeLegacyMentionPopupStyles(): void {
  if (typeof document === "undefined") return;
  document.getElementById("lcn-mention-popup-styles")?.remove();
}

export type MentionSuggestionListHandle = {
  onKeyDown: (props: { event: KeyboardEvent }) => boolean;
};

export type MentionSuggestionListProps = {
  items: MentionSuggestionItem[];
  command: (item: MentionSuggestionItem) => void;
};

export const MentionSuggestionList = forwardRef<
  MentionSuggestionListHandle,
  MentionSuggestionListProps
>(function MentionSuggestionList({ items, command }, ref) {
  useEffect(() => {
    removeLegacyMentionPopupStyles();
  }, []);

  const [selectedIndex, setSelectedIndex] = useState(0);
  const itemRefs = useRef<Array<HTMLLIElement | null>>([]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [items]);

  useEffect(() => {
    const el = itemRefs.current[selectedIndex];
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ block: "nearest" });
    }
  }, [selectedIndex]);

  const grouped = useMemo(() => {
    const acc = new Map<string, MentionSuggestionItem[]>();
    for (const item of items) {
      const key = item.category ?? "";
      const bucket = acc.get(key);
      if (bucket) {
        bucket.push(item);
      } else {
        acc.set(key, [item]);
      }
    }
    return Array.from(acc.entries());
  }, [items]);

  const select = (idx: number) => {
    const item = items[idx];
    if (item) {
      command(item);
    }
  };

  useImperativeHandle(ref, () => ({
    onKeyDown: ({ event }) => {
      if (items.length === 0) return false;
      if (event.key === "ArrowDown") {
        setSelectedIndex((i) => (i + 1) % items.length);
        return true;
      }
      if (event.key === "ArrowUp") {
        setSelectedIndex((i) => (i + items.length - 1) % items.length);
        return true;
      }
      if (event.key === "Enter" || event.key === "Tab") {
        select(selectedIndex);
        return true;
      }
      return false;
    },
  }));

  let runningIdx = 0;

  return (
    <div
      className={cn(
        "flex w-[280px] max-h-[360px] flex-col overflow-hidden rounded-lg border border-border",
        "bg-popover text-popover-foreground shadow-lg font-sans",
      )}
      role="listbox"
      aria-label="Insert contract variable"
    >
      <div className="shrink-0 border-b border-border bg-muted px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        Insert variable
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-1">
        {items.length === 0 ? (
          <p className="px-3.5 py-4 text-center text-xs text-muted-foreground">No matching variables.</p>
        ) : (
          grouped.map(([category, group]) => (
            <div key={category || "default"}>
              {category ? (
                <div className="px-2.5 pt-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {category}
                </div>
              ) : null}
              <ul role="presentation" className="m-0 list-none p-0">
                {group.map((item) => {
                  const idx = runningIdx++;
                  const active = idx === selectedIndex;
                  return (
                    <li
                      key={item.id}
                      ref={(el) => {
                        itemRefs.current[idx] = el;
                      }}
                      role="option"
                      aria-selected={active}
                      className={cn(
                        "block cursor-pointer rounded-md px-2.5 py-1.5 text-[13px] leading-snug select-none",
                        active
                          ? "bg-accent text-accent-foreground"
                          : "hover:bg-accent hover:text-accent-foreground",
                      )}
                      onMouseDown={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        select(idx);
                      }}
                      onMouseEnter={() => setSelectedIndex(idx)}
                    >
                      <div className="flex min-w-0 items-baseline gap-2">
                        <span
                          className="min-w-0 flex-1 truncate font-medium text-foreground"
                          title={item.label}
                        >
                          {item.label}
                        </span>
                        <span
                          className={cn(
                            "max-w-[50%] shrink-0 truncate rounded px-1.5 py-0.5 font-mono text-[10px] leading-none",
                            active
                              ? "bg-background/80 text-accent-foreground"
                              : "bg-muted text-muted-foreground",
                          )}
                          title={`@${item.id}`}
                        >
                          @{item.id}
                        </span>
                      </div>
                      {item.preview ? (
                        <span
                          className={cn(
                            "mt-0.5 block truncate text-[11px]",
                            active ? "text-accent-foreground/75" : "text-muted-foreground",
                          )}
                          title={item.preview}
                        >
                          {item.preview}
                        </span>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2.5 border-t border-border bg-muted px-3 py-1.5 text-[10px] text-muted-foreground">
        <span>
          <kbd className="rounded border border-border bg-background px-1 font-mono text-[10px]">
            ↑ ↓
          </kbd>{" "}
          navigate
        </span>
        <span>
          <kbd className="rounded border border-border bg-background px-1 font-mono text-[10px]">
            ↵
          </kbd>{" "}
          insert
        </span>
        <span>
          <kbd className="rounded border border-border bg-background px-1 font-mono text-[10px]">
            esc
          </kbd>{" "}
          close
        </span>
      </div>
    </div>
  );
});
