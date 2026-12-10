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
import { Check, ChevronsUpDown } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@contract-agreement/lib/cn";
import { useSvoServiceOffersInfiniteSearch } from "@contract-agreement/shared/queries/svo-service-offers-infinite.query";
import type { SvoServiceOfferListRow } from "@contract-agreement/shared/types/svo-service-offer-lite.types";

type Props = {
  value: number | null;
  onChange: (serviceOfferId: number, row?: SvoServiceOfferListRow) => void;
  disabled?: boolean;
  invalid?: boolean;
};

function offerPrimaryLabel(r: SvoServiceOfferListRow): string {
  const name = r.serviceName?.trim();
  if (name) return name;
  return `Service #${r.id}`;
}

export function ServiceOfferCombobox({ value, onChange, disabled, invalid }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 320);

  const infinite = useSvoServiceOffersInfiniteSearch(debouncedSearch, {
    enabled: open,
  });

  const rows = useMemo(
    () => infinite.data?.pages.flatMap((p) => p.items) ?? [],
    [infinite.data],
  );

  useEffect(() => {
    if (!open) setSearch("");
  }, [open]);

  const selectedRow = rows.find((r) => r.id === value);
  const label =
    selectedRow != null
      ? offerPrimaryLabel(selectedRow)
      : value != null && value > 0
        ? `Service #${value}`
        : null;

  return (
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
          <span className="truncate text-left">
            {label ?? "Select service…"}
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
                const checked = value === r.id;
                const code = r.serviceCode?.trim();
                return (
                  <CommandItem
                    key={r.id}
                    value={`${r.id}-${r.serviceName}-${r.serviceCode ?? ""}`}
                    onSelect={() => {
                      onChange(r.id, r);
                      setOpen(false);
                    }}
                  >
                    <Check
                      className={cn("size-4 shrink-0", checked ? "opacity-100" : "opacity-0")}
                    />
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate font-medium">{offerPrimaryLabel(r)}</span>
                      {code ? (
                        <span className="truncate font-mono text-xs text-muted-foreground">
                          {code}
                        </span>
                      ) : null}
                      <span className="font-mono text-[11px] text-muted-foreground">
                        id {r.id}
                      </span>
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
  );
}
