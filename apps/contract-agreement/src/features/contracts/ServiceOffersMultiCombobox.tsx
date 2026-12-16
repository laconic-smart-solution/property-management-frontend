import { useDebounce } from "@repo/hooks";
import {
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@repo/ui";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { cn } from "@contract-agreement/lib/cn";
import { useSvoServiceOffersInfiniteSearch } from "@contract-agreement/shared/queries/svo-service-offers-infinite.query";
import type { SvoServiceOfferListRow } from "@contract-agreement/shared/types/svo-service-offer-lite.types";

type Props = {
  value: number[];
  onChange: (serviceOfferIds: number[]) => void;
  disabled?: boolean;
  invalid?: boolean;
};

function offerPrimaryLabel(r: Pick<SvoServiceOfferListRow, "id" | "serviceName">): string {
  const name = r.serviceName?.trim();
  if (name) return name;
  return `Service #${r.id}`;
}

export function ServiceOffersMultiCombobox({ value, onChange, disabled, invalid }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [labels, setLabels] = useState<Record<number, string>>({});

  const debouncedSearch = useDebounce(search, 320);
  const infinite = useSvoServiceOffersInfiniteSearch(debouncedSearch, {
    enabled: open,
  });

  const rows = useMemo(
    () => infinite.data?.pages.flatMap((p) => p.items) ?? [],
    [infinite.data],
  );

  const selectedSet = useMemo(() => new Set(value.filter((id) => id > 0)), [value]);

  useEffect(() => {
    setLabels((prev) => {
      const next: Record<number, string> = {};
      for (const id of value) {
        if (id <= 0) continue;
        if (prev[id]) next[id] = prev[id];
      }
      return next;
    });
  }, [value]);

  useEffect(() => {
    if (!open) setSearch("");
  }, [open]);

  const toggle = useCallback(
    (id: number, row?: SvoServiceOfferListRow) => {
      if (id <= 0) return;
      if (selectedSet.has(id)) {
        onChange(value.filter((x) => x !== id));
        return;
      }
      onChange([...value, id]);
      if (row) {
        setLabels((prev) => ({ ...prev, [id]: offerPrimaryLabel(row) }));
      }
    },
    [onChange, selectedSet, value],
  );

  const remove = useCallback(
    (id: number) => {
      onChange(value.filter((x) => x !== id));
    },
    [onChange, value],
  );

  const summary = useMemo(() => {
    if (value.length === 0) return null;
    return value
      .map((id) => labels[id]?.trim() || `Service #${id}`)
      .join(", ");
  }, [labels, value]);

  return (
    <div className="space-y-2">
      <Popover modal={true} open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-invalid={invalid ?? false}
            disabled={disabled}
            className="h-9 w-full justify-between border-stone-200 font-normal"
          >
            <span className={cn("truncate text-left", !summary && "text-muted-foreground")}>
              {summary ?? "Select one or more services…"}
            </span>
            <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[var(--radix-popover-trigger-width)] p-0"
          align="start"
          onWheel={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
        >
          <Command shouldFilter={false}>
            <CommandInput
              placeholder="Search by name or code…"
              value={search}
              onValueChange={setSearch}
            />
            <CommandList
              className="max-h-60 overflow-y-auto overscroll-contain touch-pan-y"
              onWheel={(e) => e.stopPropagation()}
              onTouchMove={(e) => e.stopPropagation()}
            >
              <CommandEmpty>
                {infinite.isFetching && !infinite.data ? "Loading…" : "No services found."}
              </CommandEmpty>
              <CommandGroup>
                {rows.map((r) => {
                  const checked = selectedSet.has(r.id);
                  const code = r.serviceCode?.trim();
                  return (
                    <CommandItem
                      key={r.id}
                      value={`${r.id}-${r.serviceName}-${r.serviceCode ?? ""}`}
                      onSelect={() => {
                        toggle(r.id, r);
                      }}
                    >
                      <Check className={cn("size-4 shrink-0", checked ? "opacity-100" : "opacity-0")} />
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="truncate font-medium">{offerPrimaryLabel(r)}</span>
                        {code ? (
                          <span className="truncate font-mono text-xs text-muted-foreground">{code}</span>
                        ) : null}
                        <span className="font-mono text-[11px] text-muted-foreground">id {r.id}</span>
                      </span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
              {infinite.hasNextPage ? (
                <div className="border-t border-stone-100 p-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 w-full text-xs"
                    disabled={infinite.isFetchingNextPage}
                    onClick={() => void infinite.fetchNextPage()}
                  >
                    {infinite.isFetchingNextPage ? "Loading…" : "View more"}
                  </Button>
                </div>
              ) : null}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {value.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {value.map((id) => (
            <span
              key={id}
              className="bg-secondary/75 text-secondary-foreground inline-flex max-w-full items-center gap-1 rounded-full border border-stone-200/80 py-1 pl-2.5 pr-1 text-xs font-medium shadow-sm"
            >
              <span className="max-w-[14rem] truncate">
                {labels[id]?.trim() || `Service #${id}`}
              </span>
              <button
                type="button"
                className="hover:bg-muted/80 rounded-full p-0.5"
                aria-label={`Remove service ${id}`}
                onClick={() => remove(id)}
              >
                <X className="size-3.5 opacity-70" />
              </button>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
