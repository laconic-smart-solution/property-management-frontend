import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Popover,
  PopoverContent,
  PopoverTrigger,
  cn,
} from "@repo/ui";
import { Search } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ALL_KNOWN_MODULES_FOR_ROUTING,
  useModuleAuthorization,
} from "@/modules";
import { filterGlobalSearchRoutes, GLOBAL_SEARCH_ROUTES } from "@/lib/global-search";

export function GlobalSearchCombobox({
  compact = false,
}: {
  /** Icon-only trigger for narrow viewports. */
  compact?: boolean;
}) {
  const navigate = useNavigate();
  const { allowedModules, isLoading } = useModuleAuthorization();
  const effectiveAllowed = isLoading
    ? ALL_KNOWN_MODULES_FOR_ROUTING
    : allowedModules;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [contentWidth, setContentWidth] = useState<number | undefined>();

  const filtered = filterGlobalSearchRoutes(
    GLOBAL_SEARCH_ROUTES,
    effectiveAllowed,
    query,
  );

  useLayoutEffect(() => {
    if (!open) return;
    const el = triggerRef.current;
    if (!el) return;
    setContentWidth(Math.max(el.offsetWidth, compact ? 320 : el.offsetWidth));
  }, [open, compact]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const goTo = (path: string) => {
    navigate(path);
    setOpen(false);
    setQuery("");
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <PopoverTrigger asChild>
        <button
          ref={triggerRef}
          type="button"
          className={cn(
            "flex items-center gap-2 text-left text-sm text-foreground outline-none transition-colors",
            "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
            compact
              ? "size-9 justify-center rounded-lg border border-border/80 bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
              : cn(
                  "h-10 w-full rounded-xl border border-border/80 bg-muted/50 px-3.5",
                  "hover:border-border hover:bg-muted/80",
                  "data-[state=open]:border-primary/40 data-[state=open]:bg-background data-[state=open]:ring-2 data-[state=open]:ring-primary/15",
                ),
          )}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label="Search pages and navigate"
        >
          <Search
            className={cn(
              "shrink-0 text-muted-foreground",
              compact ? "size-4" : "size-4",
            )}
            aria-hidden
          />
          {!compact ? (
            <>
              <span className="min-w-0 flex-1 truncate text-muted-foreground">
                Search pages, modules, or paths…
              </span>
              <kbd className="pointer-events-none hidden h-6 shrink-0 select-none items-center gap-1 rounded-md border border-border/80 bg-background px-1.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-flex">
                <span className="text-xs">⌘</span>K
              </kbd>
            </>
          ) : null}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align={compact ? "end" : "center"}
        sideOffset={8}
        className="z-50 p-0"
        style={
          contentWidth
            ? { width: Math.min(Math.max(contentWidth, 360), 560) }
            : { width: 420 }
        }
      >
        <Command
          shouldFilter={false}
          className="max-w-none rounded-xl border-0 shadow-none"
        >
          <CommandInput
            autoFocus
            placeholder="Search by page name, path, or keyword…"
            value={query}
            onValueChange={setQuery}
          />
          <CommandList>
            <CommandEmpty>No matching pages.</CommandEmpty>
            <CommandGroup heading="Go to">
              {filtered.map((entry) => (
                <CommandItem
                  key={entry.id}
                  value={entry.id}
                  onSelect={() => goTo(entry.path)}
                  className="flex flex-col items-start gap-0.5 py-2"
                >
                  <span className="font-medium">{entry.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {entry.subtitle}
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {entry.path}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
