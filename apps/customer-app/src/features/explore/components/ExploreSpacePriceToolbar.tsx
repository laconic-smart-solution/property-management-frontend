import { useEffect, useMemo, useState } from "react";
import { ArrowDownUp, SlidersHorizontal, X } from "lucide-react";
import {
  Button,
  Input,
  Label,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@repo/ui";
import type { CustomerExploreListingMode } from "@customer-app/features/explore/lib/customer-explore-unit-filter";
import {
  exploreSpacePricePresets,
  exploreSpacePriceSortTriggerLabel,
  exploreSpacePriceUnitLabel,
  isExploreSpacePriceFilterActive,
  type ExploreSpacePriceFilter,
  type ExploreSpacePriceSort,
} from "@customer-app/features/explore/lib/explore-space-price";
import { cn } from "@customer-app/lib/cn";

type ExploreSpacePriceToolbarProps = {
  listingMode: CustomerExploreListingMode;
  filter: ExploreSpacePriceFilter;
  onFilterChange: (next: ExploreSpacePriceFilter) => void;
  className?: string;
};

function parseOptionalAmount(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const n = Number(trimmed.replace(/,/g, ""));
  if (!Number.isFinite(n) || n < 0) return undefined;
  return n;
}

export function ExploreSpacePriceToolbar({
  listingMode,
  filter,
  onFilterChange,
  className,
}: ExploreSpacePriceToolbarProps) {
  const [priceOpen, setPriceOpen] = useState(false);
  const [minDraft, setMinDraft] = useState(
    filter.min != null ? String(filter.min) : "",
  );
  const [maxDraft, setMaxDraft] = useState(
    filter.max != null ? String(filter.max) : "",
  );

  const presets = useMemo(
    () => exploreSpacePricePresets(listingMode),
    [listingMode],
  );

  useEffect(() => {
    setMinDraft(filter.min != null ? String(filter.min) : "");
    setMaxDraft(filter.max != null ? String(filter.max) : "");
  }, [filter.min, filter.max, listingMode]);

  const priceActive = filter.min != null || filter.max != null;
  const unitHint = exploreSpacePriceUnitLabel(listingMode);
  const priceLabel =
    listingMode === "rent"
      ? "Monthly price (THB)"
      : listingMode === "book"
        ? "Hourly price (THB)"
        : "Price (THB)";

  function applyRangeDraft() {
    const min = parseOptionalAmount(minDraft);
    const max = parseOptionalAmount(maxDraft);
    if (min != null && max != null && min > max) {
      onFilterChange({ ...filter, min: max, max: min });
      setMinDraft(String(max));
      setMaxDraft(String(min));
      return;
    }
    onFilterChange({ ...filter, min, max });
  }

  function clearPriceRange() {
    setMinDraft("");
    setMaxDraft("");
    onFilterChange({ ...filter, min: undefined, max: undefined });
  }

  function applyPreset(presetId: string) {
    const preset = presets.find((p) => p.id === presetId);
    if (!preset || presetId === "any") {
      clearPriceRange();
      return;
    }
    setMinDraft(preset.min != null ? String(preset.min) : "");
    setMaxDraft(preset.max != null ? String(preset.max) : "");
    onFilterChange({
      ...filter,
      min: preset.min,
      max: preset.max,
    });
  }

  function clearAll() {
    setMinDraft("");
    setMaxDraft("");
    onFilterChange({ sort: "relevance", min: undefined, max: undefined });
  }

  function isPresetActive(preset: (typeof presets)[number]): boolean {
    if (preset.id === "any") return !priceActive;
    return preset.min === filter.min && preset.max === filter.max;
  }

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-end gap-2 sm:gap-3",
        className,
      )}
    >
      {isExploreSpacePriceFilterActive(filter) ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 gap-1 px-2 text-xs text-muted-foreground"
          onClick={clearAll}
        >
          <X className="size-3.5" aria-hidden />
          Clear price
        </Button>
      ) : null}

      <Popover open={priceOpen} onOpenChange={setPriceOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className={cn(
              "h-9 gap-2 rounded-full border-border bg-card px-3.5 shadow-sm",
              priceActive && "border-primary/40 bg-primary/5",
            )}
          >
            <SlidersHorizontal className="size-3.5 text-muted-foreground" aria-hidden />
            <span className="text-sm font-medium">Price</span>
            {priceActive ? (
              <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                On
              </span>
            ) : null}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-[min(100vw-2rem,20rem)] p-4">
          <p className="text-sm font-semibold text-foreground">{priceLabel}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Only spaces with a listed price are included when a range is set.
          </p>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {presets.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                  isPresetActive(p)
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-muted/40 text-muted-foreground hover:bg-muted",
                )}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label htmlFor="explore-price-min" className="text-xs">
                Min {unitHint}
              </Label>
              <Input
                id="explore-price-min"
                type="number"
                min={0}
                inputMode="numeric"
                placeholder="0"
                value={minDraft}
                onChange={(e) => setMinDraft(e.target.value)}
                onBlur={() => applyRangeDraft()}
                onKeyDown={(e) => {
                  if (e.key === "Enter") applyRangeDraft();
                }}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="explore-price-max" className="text-xs">
                Max {unitHint}
              </Label>
              <Input
                id="explore-price-max"
                type="number"
                min={0}
                inputMode="numeric"
                placeholder="Any"
                value={maxDraft}
                onChange={(e) => setMaxDraft(e.target.value)}
                onBlur={() => applyRangeDraft()}
                onKeyDown={(e) => {
                  if (e.key === "Enter") applyRangeDraft();
                }}
              />
            </div>
          </div>

          <div className="mt-3 flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                clearPriceRange();
              }}
            >
              Reset range
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                applyRangeDraft();
                setPriceOpen(false);
              }}
            >
              Apply
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      <Select
        value={filter.sort}
        onValueChange={(v) =>
          onFilterChange({ ...filter, sort: v as ExploreSpacePriceSort })
        }
      >
        <SelectTrigger
          className={cn(
            "h-9 w-auto max-w-[8.5rem] gap-1.5 rounded-full border-border bg-card px-3.5 text-sm font-medium shadow-sm",
            "focus:ring-primary/25 [&>svg:last-child]:size-3.5 [&>svg:last-child]:opacity-50",
            filter.sort !== "relevance" && "border-primary/40 bg-primary/5 text-primary",
          )}
          aria-label={`Sort: ${exploreSpacePriceSortTriggerLabel(filter.sort)}`}
        >
          <ArrowDownUp className="size-3.5 shrink-0 opacity-70" aria-hidden />
          <span className="truncate">
            {exploreSpacePriceSortTriggerLabel(filter.sort)}
          </span>
        </SelectTrigger>
        <SelectContent align="end" className="min-w-[11rem]">
          <SelectItem value="relevance">Recommended</SelectItem>
          <SelectItem value="price-asc">Price · low to high</SelectItem>
          <SelectItem value="price-desc">Price · high to low</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
