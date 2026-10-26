import { useDebounce } from "@repo/hooks";
import { Button, Input, cn } from "@repo/ui";
import { Check, ChevronsUpDown, X, Building2, Search, Users, Tag } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { postPrtyUnitsPageable } from "../shared/api/prty-units-api";
import type { PrtyUnitDto } from "@repo/property-management/src/shared/types/prty-api.types";

import { getUnitAvailabilitySummary, type ExistingBookingSlot } from "../lib/booking-availability.utils";

export interface SelectedUnitItem {
  id: number;
  unitRef: string;
  name: string;
  code?: string | null;
  capacity?: number | null;
  pricePerMinute?: number | null;
  pricePerHour?: number | null;
  pricePerDay?: number | null;
  pricePerSlot?: number | null;
  startTime?: string;
  endTime?: string;
  isDayPass?: boolean | null;
  dayPassPackageId?: number | null;
  dayPassPackageName?: string | null;
  dayPassPackagePrice?: number | null;
}

export interface PrtyUnitMultiSelectProps {
  selectedUnits: SelectedUnitItem[];
  scheduleDate?: string;
  existingSlots?: ExistingBookingSlot[];
  onChange: (units: SelectedUnitItem[]) => void;
  disabled?: boolean;
  placeholder?: string;
  defaultStartTime?: string;
  defaultEndTime?: string;
  showChips?: boolean;
}

export function resolveUnitCapacity(u: { capacity?: number | null } | null | undefined): number {
  if (!u) return 5;
  const cap = u.capacity;
  if (typeof cap === "number" && cap > 0) return cap;
  return 5;
}

export function resolveUnitPricePerDay(
  u: { pricePerDay?: number | null; price_per_day?: number | null } | null | undefined
): number {
  if (!u) return 0;
  const uRaw = u as unknown as Record<string, unknown>;
  if (typeof uRaw.pricePerDay === "number" && !isNaN(uRaw.pricePerDay)) return uRaw.pricePerDay;
  if (typeof uRaw.price_per_day === "number" && !isNaN(uRaw.price_per_day)) return uRaw.price_per_day;
  return 0;
}

export function resolveUnitHourlyRate(
  u: {
    pricePerHour?: number | null;
    price_per_hour?: number | null;
    pricePerMinute?: number | null;
    price_per_minute?: number | null;
  } | null | undefined
): number {
  if (!u) return 0;
  const uRaw = u as unknown as Record<string, unknown>;
  if (typeof uRaw.pricePerHour === "number" && (uRaw.pricePerHour as number) > 0) return uRaw.pricePerHour as number;
  if (typeof uRaw.price_per_hour === "number" && (uRaw.price_per_hour as number) > 0) return uRaw.price_per_hour as number;
  if (typeof uRaw.pricePerMinute === "number" && (uRaw.pricePerMinute as number) > 0) return Math.round((uRaw.pricePerMinute as number) * 60);
  if (typeof uRaw.price_per_minute === "number" && (uRaw.price_per_minute as number) > 0) return Math.round((uRaw.price_per_minute as number) * 60);
  return 0;
}

function unitLabel(u: PrtyUnitDto | SelectedUnitItem): string {
  const name = u.name?.trim();
  const code = u.code?.trim();
  if (name && code) return `${name} (${code})`;
  return name || code || `Unit #${u.id}`;
}

export function PrtyUnitMultiSelect({
  selectedUnits,
  scheduleDate,
  existingSlots = [],
  onChange,
  disabled = false,
  placeholder = "Select units...",
  defaultStartTime = "08:00",
  defaultEndTime = "22:00",
  showChips = true,
}: PrtyUnitMultiSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 250);

  const [units, setUnits] = useState<PrtyUnitDto[]>([]);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    if (!open) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  // Fetch real units
  useEffect(() => {
    let active = true;
    setLoading(true);
    const q = debouncedSearch.trim();

    postPrtyUnitsPageable({
      pageNumber: 1,
      pageSize: 50,
      filter: {
        ...(q ? { keyword: q } : {}),
      },
    })
      .then((res) => {
        if (!active) return;
        const items = res?.data ?? [];
        setUnits(items);
      })
      .catch(() => {
        if (!active) return;
        setUnits([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [debouncedSearch]);

  const selectedIds = useMemo(() => new Set(selectedUnits.map((u) => u.id)), [selectedUnits]);

  const toggleUnit = (u: PrtyUnitDto) => {
    if (u.id == null) return;
    if (selectedIds.has(u.id)) {
      onChange(selectedUnits.filter((item) => item.id !== u.id));
    } else {
      const capacity = resolveUnitCapacity(u);
      const hourly = resolveUnitHourlyRate(u);

      onChange([
        ...selectedUnits,
        {
          id: u.id,
          unitRef: String(u.id),
          name: u.name || `Unit #${u.id}`,
          code: u.code ?? undefined,
          capacity: capacity,
          pricePerHour: hourly,
          pricePerMinute: u.pricePerMinute ?? undefined,
          pricePerDay: (u.pricePerDay as number | undefined) ?? undefined,
          startTime: (u.availableFromTime ? u.availableFromTime.slice(0, 5) : defaultStartTime) || "08:00",
          endTime: (u.availableToTime ? u.availableToTime.slice(0, 5) : defaultEndTime) || "22:00",
          isDayPass: Boolean(u.isDayPass),
        },
      ]);
    }
  };

  const removeUnit = (id: number) => {
    onChange(selectedUnits.filter((u) => u.id !== id));
  };

  return (
    <div ref={containerRef} className="relative space-y-2">
      {/* Trigger Button */}
      <Button
        type="button"
        variant="outline"
        role="combobox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "w-full justify-between font-normal text-left h-auto min-h-10 py-1.5 px-3 bg-background cursor-pointer",
          open && "ring-2 ring-primary/40 border-primary"
        )}
      >
        <span className="text-foreground flex items-center gap-2 text-xs">
          <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
          {selectedUnits.length === 0 ? (
            <span className="text-muted-foreground">{placeholder}</span>
          ) : (
            <span className="font-semibold text-primary">{selectedUnits.length} unit(s) selected</span>
          )}
        </span>
        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
      </Button>

      {/* Floating Dropdown Card */}
      {open && (
        <div
          ref={dropdownRef}
          className="absolute z-50 left-0 top-full mt-1.5 w-full sm:w-[400px] rounded-xl border border-border bg-popover text-popover-foreground shadow-xl animate-in fade-in-50 zoom-in-95 duration-150 overflow-hidden flex flex-col"
        >
          {/* Search Header */}
          <div className="p-2 border-b border-border bg-muted/30">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search by name, code or floor..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-8 pl-8 pr-7 text-xs bg-background"
                autoFocus
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2 top-2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Heading */}
          <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground bg-muted/20 border-b border-border/50 flex items-center justify-between">
            <span>Available Units</span>
            {units.length > 0 && <span>{units.length} total</span>}
          </div>

          {/* Smooth Scrollable Unit List Container */}
          <div
            className="max-h-64 overflow-y-auto overscroll-contain p-1.5 divide-y divide-border/40 space-y-1"
            style={{
              scrollbarWidth: "thin",
            }}
          >
            {loading && (
              <div className="p-4 text-center text-xs text-muted-foreground animate-pulse">
                Loading available units…
              </div>
            )}

            {!loading && units.length === 0 && (
              <div className="p-6 text-center text-xs text-muted-foreground">
                No units match &ldquo;{search}&rdquo;
              </div>
            )}

            {!loading &&
              units.map((u) => {
                const isSelected = u.id != null && selectedIds.has(u.id);
                const capacity = resolveUnitCapacity(u);
                const hourly = resolveUnitHourlyRate(u);

                const avail = scheduleDate && u.id
                  ? getUnitAvailabilitySummary(u.id, scheduleDate, existingSlots)
                  : null;

                return (
                  <div
                    key={u.id}
                    onClick={() => toggleUnit(u)}
                    className={cn(
                      "flex items-center justify-between p-2.5 rounded-lg cursor-pointer text-xs transition-colors hover:bg-accent/80 gap-2",
                      isSelected && "bg-amber-500/10 dark:bg-amber-950/30"
                    )}
                  >
                    <div className="flex flex-col min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={cn("font-medium text-foreground text-xs", isSelected && "font-bold text-amber-900 dark:text-amber-300")}>
                          {unitLabel(u)}
                        </span>
                        {avail && (
                          <span
                            className={cn(
                              "text-[10px] px-1.5 py-0.2 rounded font-medium",
                              avail.status === "AVAILABLE" && "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20",
                              avail.status === "PARTIALLY_BOOKED" && "bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30",
                              avail.status === "FULLY_BOOKED" && "bg-destructive/15 text-destructive border border-destructive/30 font-bold"
                            )}
                          >
                            {avail.summaryLabel}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 text-[10px] text-muted-foreground flex-wrap">
                        {u.floorDisplayName && <span>{u.floorDisplayName}</span>}
                        {u.floorDisplayName && <span>•</span>}
                        <span className="flex items-center gap-1 font-medium text-foreground/80">
                          <Users className="h-3 w-3 text-primary shrink-0" />
                          <span>{capacity} persons</span>
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-0.5 font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                          <Tag className="h-3 w-3 shrink-0" />
                          <span>
                            {Boolean(u.isDayPass || u.code === "23-000")
                              ? "Day Pass Package"
                              : `THB ${resolveUnitPricePerDay(u).toLocaleString()}/day`}
                          </span>
                        </span>
                      </div>
                    </div>
                    <div
                      className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
                        isSelected
                          ? "border-amber-600 bg-amber-600 text-white dark:border-amber-500 dark:bg-amber-500"
                          : "border-input bg-background"
                      )}
                    >
                      {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                    </div>
                  </div>
                );
              })}
          </div>

          {/* Footer with Selection Count & Done Button */}
          <div className="p-2 border-t border-border bg-muted/40 flex items-center justify-between text-xs">
            <span className="text-[11px] text-muted-foreground font-medium">
              {selectedUnits.length} unit(s) selected
            </span>
            <Button
              type="button"
              size="sm"
              variant="default"
              onClick={() => setOpen(false)}
              className="h-7 px-3 text-xs font-semibold"
            >
              Done
            </Button>
          </div>
        </div>
      )}

      {/* Selected Unit Badges / Chips */}
      {showChips !== false && selectedUnits.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {selectedUnits.map((u) => {
            const cap = resolveUnitCapacity(u);
            const hourly = resolveUnitHourlyRate(u);
            return (
              <span
                key={u.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-900 dark:text-amber-200 border border-amber-500/30"
              >
                <span>{unitLabel(u)}</span>
                <span className="text-[10px] opacity-80 font-normal">({cap} p. • ฿{hourly}/hr)</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeUnit(u.id);
                  }}
                  className="text-amber-700/70 hover:text-amber-900 dark:text-amber-300/70 dark:hover:text-amber-100 cursor-pointer focus:outline-none"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
