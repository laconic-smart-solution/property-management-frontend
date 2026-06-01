import { useDebounce } from "@repo/hooks";
import {
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  cn,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@repo/ui";
import { Check, ChevronsUpDown } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { postPrtyUnitsPageable } from "../shared/api/prty-units-api";
import { isPrtyUnitFreeForAdminSlotSelection } from "../shared/lib/admin-booking-unit-availability";
import type { PrtyUnitDto } from "@repo/property-management/src/shared/types/prty-api.types";

const PAGE_SIZE = 20;

/** Value sent to booking APIs: prefer unit code, else numeric id string. */
export function unitRefForBooking(u: PrtyUnitDto): string {
  const code = u.code?.trim();
  if (code) return code;
  if (u.id != null && Number.isFinite(u.id)) return String(Math.trunc(u.id));
  return "";
}

function primaryLabel(u: PrtyUnitDto): string {
  const name = u.name?.trim();
  const code = u.code?.trim();
  if (name && code) return `${name} (${code})`;
  return name || code || (u.id != null ? `Unit #${u.id}` : "Unit");
}

function subtitle(u: PrtyUnitDto): string | null {
  const bits: string[] = [];
  if (u.floorDisplayName?.trim()) bits.push(u.floorDisplayName.trim());
  if (u.id != null) bits.push(`id ${u.id}`);
  return bits.length > 0 ? bits.join(" · ") : null;
}

/** When set, list is narrowed like customer hourly booking (catalog + hours + same-day slot conflicts). */
export type PrtyUnitSlotAvailability = {
  requestedSlots: string[];
  stepMinutes: number;
  /** Null while loading; omit overlap checks until loaded when used with loadingOccupancy in UI only. */
  bookedSlotsByUnitId: Map<number, Set<string>> | null;
};

export type PrtyUnitComboboxProps = {
  valueRef: string;
  selectedUnit: PrtyUnitDto | null;
  onChange: (unitRef: string, unit: PrtyUnitDto | null) => void;
  disabled?: boolean;
  invalid?: boolean;
  /** When entity isn’t in the current result list (e.g. loaded booking). */
  fallbackLabel?: string;
  slotAvailability?: PrtyUnitSlotAvailability | null;
};

export function PrtyUnitCombobox({
  valueRef,
  selectedUnit,
  onChange,
  disabled,
  invalid,
  fallbackLabel,
  slotAvailability,
}: PrtyUnitComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 320);
  const [items, setItems] = useState<PrtyUnitDto[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setPage(1);
    setItems([]);
  }, [open, debouncedSearch]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    const q = debouncedSearch.trim();
    void postPrtyUnitsPageable({
        pageNumber: page,
        pageSize: PAGE_SIZE,
        sortBy: "name",
        sortOrder: "ASC",
        filter: {
          ...(q ? { keyword: q } : {}),
          status: "AVAILABLE",
          bookable: true,
          rentable: false,
          reservable: true,
        },
      })
      .then((result) => {
        if (cancelled) return;
        setLoadError(null);
        const rows = result.data;
        if (page === 1) {
          setItems(rows);
        } else {
          setItems((prev) => [...prev, ...rows]);
        }
        const totalPages = result.totalPages;
        if (totalPages != null && totalPages > 0) {
          setHasMore(page < totalPages);
        } else {
          setHasMore(rows.length >= PAGE_SIZE);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          if (page === 1) setItems([]);
          setHasMore(false);
          setLoadError(err instanceof Error ? err.message : "Could not load units.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, debouncedSearch, page]);

  useEffect(() => {
    if (!open) setSearch("");
  }, [open]);

  const visibleItems = useMemo(() => {
    if (!slotAvailability?.requestedSlots?.length) {
      return items;
    }
    const { requestedSlots: rs, stepMinutes: st, bookedSlotsByUnitId: occ } = slotAvailability;
    return items.filter((u) =>
      isPrtyUnitFreeForAdminSlotSelection(u, rs, st, occ),
    );
  }, [items, slotAvailability]);

  const normalizedRef = valueRef.trim();
  const matched =
    visibleItems.find((u) => unitRefForBooking(u) === normalizedRef) ??
    selectedUnit;
  const label =
    matched != null
      ? primaryLabel(matched)
      : normalizedRef
        ? (fallbackLabel?.trim() || normalizedRef)
        : null;

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={(o) => !disabled && setOpen(o)}>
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
            <span className="truncate text-left">{label ?? "Select unit…"}</span>
            <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
          <Command shouldFilter={false}>
            <CommandInput
              placeholder="Search by unit name or code…"
              value={search}
              onValueChange={setSearch}
            />
            <CommandList>
              <CommandEmpty>
                {loading && page === 1
                  ? "Loading…"
                  : items.length === 0
                    ? "No units found."
                    : "No units available for this date and time."}
              </CommandEmpty>
              <CommandGroup>
                {visibleItems.flatMap((u) => {
                  const ref = unitRefForBooking(u);
                  if (!ref) return [];
                  const checked = normalizedRef === ref;
                  const sub = subtitle(u);
                  return [
                    <CommandItem
                      key={`${u.id ?? ref}`}
                      value={`${u.id}-${ref}-${u.name ?? ""}`}
                      onSelect={() => {
                        onChange(ref, u);
                        setOpen(false);
                      }}
                    >
                      <Check className={cn("size-4 shrink-0", checked ? "opacity-100" : "opacity-0")} />
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="truncate font-medium">{primaryLabel(u)}</span>
                        {sub ? (
                          <span className="truncate text-xs text-muted-foreground">{sub}</span>
                        ) : null}
                        <span className="font-mono text-[11px] text-muted-foreground">ref {ref}</span>
                      </span>
                    </CommandItem>,
                  ];
                })}
              </CommandGroup>
              {hasMore ? (
                <div className="border-t border-stone-100 p-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 w-full text-xs"
                    disabled={loading}
                    onClick={() => void setPage((p) => p + 1)}
                  >
                    {loading && page > 1 ? "Loading…" : "View more"}
                  </Button>
                </div>
              ) : null}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {normalizedRef && !disabled ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 px-2 text-xs"
          onClick={() => onChange("", null)}
        >
          Clear unit
        </Button>
      ) : null}
      {loadError ? (
        <p className="rounded-md border border-red-200 bg-red-50 px-2 py-1.5 text-xs text-red-800">{loadError}</p>
      ) : null}
    </div>
  );
}
