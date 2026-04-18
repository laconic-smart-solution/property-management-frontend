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

export function GlobalSearchCombobox() {
  const navigate = useNavigate();
  const { allowedModules, isLoading } = useModuleAuthorization();
  const effectiveAllowed = isLoading ? ALL_KNOWN_MODULES_FOR_ROUTING : allowedModules;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [contentWidth, setContentWidth] = useState<number | undefined>();

  const filtered = filterGlobalSearchRoutes(GLOBAL_SEARCH_ROUTES, effectiveAllowed, query);

  useLayoutEffect(() => {
    if (!open) return;
    const el = triggerRef.current;
    if (!el) return;
    setContentWidth(el.offsetWidth);
  }, [open]);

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
            "flex h-9 w-full items-center gap-2 rounded-md border border-input bg-muted px-3 text-left text-sm text-foreground outline-none transition-shadow",
            "hover:bg-muted/80 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25",
          )}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label="Search pages and navigate"
        >
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="truncate text-muted-foreground">Search pages…</span>
          <kbd className="pointer-events-none ml-auto hidden h-5 select-none items-center gap-0.5 rounded border border-border bg-background px-1.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-flex">
            ⌘K
          </kbd>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={6}
        className="z-50 p-0"
        style={contentWidth ? { width: contentWidth } : undefined}
      >
        <Command shouldFilter={false} className="max-w-none rounded-md border-0 shadow-none">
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
                  <span className="text-xs text-muted-foreground">{entry.subtitle}</span>
                  <span className="font-mono text-[11px] text-muted-foreground">{entry.path}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
