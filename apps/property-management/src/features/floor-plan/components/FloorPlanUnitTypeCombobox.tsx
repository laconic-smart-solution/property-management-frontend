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
import { Check, ChevronsUpDown, Layers } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { UnitTypesManageDialog } from "@property-management/features/unit-types/components/UnitTypesManageDialog";
import { cn } from "@property-management/lib/cn";
import { usePrtyUnitTypesInfiniteSearch } from "@property-management/shared/queries/prty-unit-type.query";

export type FloorPlanUnitTypeSelection = {
  id: number;
  type: string;
  color: string;
};

type Props = {
  value: number | null;
  displayName?: string;
  displayColor?: string;
  onSelect: (row: FloorPlanUnitTypeSelection) => void;
  disabled?: boolean;
};

export function FloorPlanUnitTypeCombobox({
  value,
  displayName,
  displayColor,
  onSelect,
  disabled,
}: Props) {
  const [open, setOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 320);

  const infinite = usePrtyUnitTypesInfiniteSearch(debouncedSearch, {
    enabled: open,
  });

  const rows = useMemo(
    () => infinite.data?.pages.flatMap((p) => p.data) ?? [],
    [infinite.data],
  );

  useEffect(() => {
    if (!open) setSearch("");
  }, [open]);

  const selectedRow = rows.find((r) => r.id === value);
  const label =
    selectedRow?.type ??
    (displayName?.trim() ? displayName : null) ??
    (value != null ? `Type #${value}` : null);
  const swatchColor =
    selectedRow?.color ?? displayColor ?? undefined;

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled}
            className="h-9 w-full justify-between border-stone-200 font-normal"
          >
            <span className="flex min-w-0 items-center gap-2">
              {swatchColor ? (
                <span
                  className="inline-block size-2.5 shrink-0 rounded-sm border border-stone-200"
                  style={{ backgroundColor: swatchColor }}
                />
              ) : null}
              <span className="truncate text-left">
                {label ?? "Select unit type"}
              </span>
            </span>
            <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[var(--radix-popover-trigger-width)] p-0"
          align="start"
        >
          <Command shouldFilter={false}>
            <CommandInput
              placeholder="Search by name…"
              value={search}
              onValueChange={setSearch}
            />
            <CommandList>
              <CommandEmpty>
                {infinite.isFetching && !infinite.data
                  ? "Loading…"
                  : "No unit types found."}
              </CommandEmpty>
              <CommandGroup>
                {rows.map((r) => {
                  const id = r.id;
                  if (id == null) return null;
                  const checked = value === id;
                  return (
                    <CommandItem
                      key={id}
                      value={`${id}-${r.type ?? ""}`}
                      onSelect={() => {
                        onSelect({
                          id,
                          type: r.type ?? "",
                          color: r.color ?? "#6366f1",
                        });
                        setOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "size-4 shrink-0",
                          checked ? "opacity-100" : "opacity-0",
                        )}
                      />
                      <span
                        className="inline-block size-2.5 shrink-0 rounded-sm border border-stone-200"
                        style={{
                          backgroundColor: r.color ?? "#ccc",
                        }}
                      />
                      <span className="truncate">{r.type ?? `Type #${id}`}</span>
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
              <div className="border-t border-stone-100 p-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 w-full gap-1.5 text-xs"
                  onClick={() => {
                    setOpen(false);
                    setManageOpen(true);
                  }}
                >
                  <Layers className="size-3.5" />
                  Manage unit types
                </Button>
              </div>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      <UnitTypesManageDialog open={manageOpen} onOpenChange={setManageOpen} />
    </>
  );
}
