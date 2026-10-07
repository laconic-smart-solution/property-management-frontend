import { useDebounce } from "@repo/hooks";
import { Button, Input, cn } from "@repo/ui";
import { Check, ChevronsUpDown, Search, X, Building2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { prtyUnitService } from "@property-management/shared/services/prty-unit.service";
import type { PrtyUnitDto } from "@property-management/shared/types/prty-api.types";
import {
  prtyUnitToMultiBookingUnit,
  unitDisplayLabel,
  type MultiBookingUnit,
} from "@customer-app/features/booking/lib/multi-booking";

export function ExploreUnitMultiSelect({
  selectedUnits,
  onChange,
  disabled = false,
  placeholder = "Select one or more spaces…",
}: {
  selectedUnits: MultiBookingUnit[];
  onChange: (units: MultiBookingUnit[]) => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 250);
  const [units, setUnits] = useState<PrtyUnitDto[]>([]);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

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
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const q = debouncedSearch.trim();
    void prtyUnitService
      .page({
        pageNumber: 1,
        pageSize: 50,
        sortBy: "name",
        sortOrder: "ASC",
        filter: {
          status: "AVAILABLE",
          reservable: true,
          bookable: true,
          ...(q ? { keyword: q } : {}),
        },
      })
      .then((res) => {
        if (!active) return;
        setUnits(res.data ?? []);
      })
      .catch(() => {
        if (active) setUnits([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debouncedSearch]);

  const selectedIds = useMemo(
    () => new Set(selectedUnits.map((u) => u.id)),
    [selectedUnits],
  );

  function toggleUnit(dto: PrtyUnitDto) {
    const mapped = prtyUnitToMultiBookingUnit(dto);
    if (!mapped) return;
    if (selectedIds.has(mapped.id)) {
      onChange(selectedUnits.filter((item) => item.id !== mapped.id));
      return;
    }
    onChange([...selectedUnits, mapped]);
  }

  return (
    <div ref={containerRef} className="relative space-y-2">
      <Button
        type="button"
        variant="outline"
        role="combobox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "h-auto min-h-10 w-full cursor-pointer justify-between px-3 py-1.5 text-left font-normal",
          open && "border-primary ring-2 ring-primary/40",
        )}
      >
        <span className="flex items-center gap-2 text-xs text-foreground">
          <Building2 className="size-4 shrink-0 text-muted-foreground" />
          {selectedUnits.length === 0 ? (
            <span className="text-muted-foreground">{placeholder}</span>
          ) : (
            <span className="font-semibold text-primary">
              {selectedUnits.length} space{selectedUnits.length === 1 ? "" : "s"} selected
            </span>
          )}
        </span>
        <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
      </Button>

      {open ? (
        <div className="absolute top-full left-0 z-50 mt-1.5 flex w-full flex-col overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-xl sm:w-[380px]">
          <div className="border-b border-border bg-muted/30 p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-2.5 size-3.5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search by name or code…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-8 bg-background pr-7 pl-8 text-xs"
                autoFocus
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute top-2 right-2 cursor-pointer text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              ) : null}
            </div>
          </div>
          <div className="max-h-60 overflow-y-auto overscroll-contain p-1">
            {loading ? (
              <p className="animate-pulse p-4 text-center text-xs text-muted-foreground">
                Loading spaces…
              </p>
            ) : null}
            {!loading && units.length === 0 ? (
              <p className="p-6 text-center text-xs text-muted-foreground">
                No spaces match “{search}”
              </p>
            ) : null}
            {!loading
              ? units.map((u) => {
                  const isSelected = u.id != null && selectedIds.has(u.id);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => toggleUnit(u)}
                      className={cn(
                        "flex w-full cursor-pointer items-center justify-between rounded-lg p-2 text-left text-xs hover:bg-accent/80",
                        isSelected && "bg-[#E7AE59]/15",
                      )}
                    >
                      <span className="min-w-0 pr-2">
                        <span
                          className={cn(
                            "block font-medium text-foreground",
                            isSelected && "font-bold",
                          )}
                        >
                          {unitDisplayLabel(u)}
                        </span>
                        {u.floorDisplayName ? (
                          <span className="text-[10px] text-muted-foreground">
                            {u.floorDisplayName}
                          </span>
                        ) : null}
                      </span>
                      <span
                        className={cn(
                          "flex size-4 shrink-0 items-center justify-center rounded border",
                          isSelected
                            ? "border-[#D49A42] bg-[#D49A42] text-white"
                            : "border-input bg-background",
                        )}
                      >
                        {isSelected ? <Check className="size-3 stroke-3" /> : null}
                      </span>
                    </button>
                  );
                })
              : null}
          </div>
          <div className="flex items-center justify-between border-t border-border bg-muted/40 p-2 text-xs">
            <span className="text-[11px] font-medium text-muted-foreground">
              {selectedUnits.length} selected
            </span>
            <Button
              type="button"
              size="sm"
              onClick={() => setOpen(false)}
              className="h-7 px-3 text-xs font-semibold text-white"
            >
              Done
            </Button>
          </div>
        </div>
      ) : null}

      {selectedUnits.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {selectedUnits.map((u) => (
            <span
              key={u.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E7AE59]/40 bg-[#E7AE59]/15 px-2.5 py-1 text-xs font-semibold text-[#6B4E16]"
            >
              {unitDisplayLabel(u)}
              <button
                type="button"
                onClick={() => onChange(selectedUnits.filter((x) => x.id !== u.id))}
                className="cursor-pointer text-[#6B4E16]/70 hover:text-[#6B4E16]"
                aria-label={`Remove ${unitDisplayLabel(u)}`}
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
