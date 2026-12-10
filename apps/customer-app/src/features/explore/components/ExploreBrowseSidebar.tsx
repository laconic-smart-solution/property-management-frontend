import type { ReactNode } from "react";
import { Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@repo/ui";
import type { PrtyBuildingDto, PrtyProjectDto, PrtyUnitTypeDto } from "@property-management/shared/types/prty-api.types";
import type { CustomerExploreListingMode } from "@customer-app/features/explore/lib/customer-explore-unit-filter";
import {
  exploreSpacePricePresets,
  exploreSpacePriceUnitLabel,
  type ExploreSpacePriceFilter,
} from "@customer-app/features/explore/lib/explore-space-price";
import { cn } from "@customer-app/lib/cn";
import type { ExploreLocationOption } from "@customer-app/features/explore/components/ExploreListToolbar";

type ExploreBrowseSidebarProps = {
  listingMode: CustomerExploreListingMode;
  onListingModeChange: (mode: CustomerExploreListingMode) => void;
  search: string;
  onSearchChange: (v: string) => void;
  countries: ExploreLocationOption[];
  cities: ExploreLocationOption[];
  countryId: number | "all";
  cityId: number | "all";
  onCountryChange: (v: number | "all") => void;
  onCityChange: (v: number | "all") => void;
  showPlaceFilters: boolean;
  projects: PrtyProjectDto[];
  buildings: PrtyBuildingDto[];
  projectId: number | "all";
  buildingId: number | "all";
  onProjectChange: (v: number | "all") => void;
  onBuildingChange: (v: number | "all") => void;
  unitTypes: PrtyUnitTypeDto[];
  unitTypeId: number | undefined;
  onUnitTypeChange: (id: number | undefined) => void;
  unitTypeLabel: (raw: string | undefined, id: number) => string;
  priceFilter: ExploreSpacePriceFilter;
  onPriceFilterChange: (next: ExploreSpacePriceFilter) => void;
  filtersActive: boolean;
  onClear: () => void;
  catalogPending: boolean;
};

function FilterGroup({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <details open className="group border-b border-border/70 py-3">
      <summary className="flex cursor-pointer list-none items-center justify-between text-[13px] font-semibold text-foreground [&::-webkit-details-marker]:hidden">
        {title}
        <span className="text-xs font-normal text-muted-foreground group-open:hidden">
          +
        </span>
        <span className="hidden text-xs font-normal text-muted-foreground group-open:inline">
          −
        </span>
      </summary>
      <div className="mt-2 space-y-0.5">{children}</div>
    </details>
  );
}

function FilterRow({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2 rounded-md px-1 py-1.5 text-left text-[13px] transition-colors",
        active
          ? "font-medium text-foreground"
          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "flex size-3.5 shrink-0 items-center justify-center rounded-full border transition-colors",
          active ? "border-primary" : "border-muted-foreground/50",
        )}
      >
        {active ? <span className="size-1.5 rounded-full bg-primary" /> : null}
      </span>
      {children}
    </button>
  );
}

export function ExploreBrowseSidebar({
  listingMode,
  onListingModeChange,
  search,
  onSearchChange,
  countries,
  cities,
  countryId,
  cityId,
  onCountryChange,
  onCityChange,
  showPlaceFilters,
  projects,
  buildings,
  projectId,
  buildingId,
  onProjectChange,
  onBuildingChange,
  unitTypes,
  unitTypeId,
  onUnitTypeChange,
  unitTypeLabel,
  priceFilter,
  onPriceFilterChange,
  filtersActive,
  onClear,
  catalogPending,
}: ExploreBrowseSidebarProps) {
  const presets = exploreSpacePricePresets(listingMode);
  const citiesForCountry =
    countryId === "all"
      ? cities
      : cities.filter((c) => c.countryId === countryId);
  const unitHint = exploreSpacePriceUnitLabel(listingMode);

  function isPresetActive(preset: (typeof presets)[number]): boolean {
    if (preset.id === "any") {
      return priceFilter.min == null && priceFilter.max == null;
    }
    return preset.min === priceFilter.min && preset.max === priceFilter.max;
  }

  return (
    <div className="space-y-1 ">
      <div className="flex  items-center justify-between gap-2 pb-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Filter results
        </p>
        {filtersActive ? (
          <button
            type="button"
            onClick={onClear}
            className="text-[11px] font-medium text-primary underline-offset-2 hover:underline"
          >
            Clear
          </button>
        ) : null}
      </div>

      <div className="pb-2">
        <Label htmlFor="explore-sidebar-search" className="sr-only">
          Search
        </Label>
        <input
          id="explore-sidebar-search"
          type="search"
          placeholder="Search spaces…"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-[13px] outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/25"
        />
      </div>

      <FilterGroup title="Listing">
        <FilterRow
          active={listingMode === "any"}
          onClick={() => onListingModeChange("any")}
        >
          Any listing
        </FilterRow>
        <FilterRow
          active={listingMode === "book"}
          onClick={() => onListingModeChange("book")}
        >
          Book by the hour
        </FilterRow>
        <FilterRow
          active={listingMode === "rent"}
          onClick={() => onListingModeChange("rent")}
        >
          Rent monthly
        </FilterRow>
      </FilterGroup>

      <FilterGroup title="Price">
        {presets.map((preset) => (
          <FilterRow
            key={preset.id}
            active={isPresetActive(preset)}
            onClick={() =>
              onPriceFilterChange({
                ...priceFilter,
                min: preset.min,
                max: preset.max,
              })
            }
          >
            {preset.label}
          </FilterRow>
        ))}
        <p className="px-1 pt-1 text-[11px] text-muted-foreground">
          {listingMode === "any"
            ? "Choose Book or Rent to filter by price."
            : `Amounts in THB ${unitHint}`}
        </p>
      </FilterGroup>

      <FilterGroup title="Location">
        <div className="space-y-2 px-1 py-1">
          <Select
            value={countryId === "all" ? "all" : String(countryId)}
            onValueChange={(v) => {
              onCountryChange(v === "all" ? "all" : Number(v));
              onCityChange("all");
            }}
            disabled={catalogPending}
          >
            <SelectTrigger className="h-8 w-full rounded-md text-[13px]">
              <SelectValue placeholder="All countries" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All countries</SelectItem>
              {countries.map((c) => (
                <SelectItem key={c.id} value={String(c.id)}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={cityId === "all" ? "all" : String(cityId)}
            onValueChange={(v) => onCityChange(v === "all" ? "all" : Number(v))}
            disabled={catalogPending || citiesForCountry.length === 0}
          >
            <SelectTrigger className="h-8 w-full rounded-md text-[13px]">
              <SelectValue placeholder="All cities" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All cities</SelectItem>
              {citiesForCountry.map((c) => (
                <SelectItem key={c.id} value={String(c.id)}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </FilterGroup>

      {showPlaceFilters ? (
        <FilterGroup title="Place">
          <div className="space-y-2 px-1 py-1">
            <Select
              value={projectId === "all" ? "all" : String(projectId)}
              onValueChange={(v) => {
                onProjectChange(v === "all" ? "all" : Number(v));
                onBuildingChange("all");
              }}
              disabled={catalogPending}
            >
              <SelectTrigger className="h-8 w-full rounded-md text-[13px]">
                <SelectValue placeholder="All projects" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All projects</SelectItem>
                {projects.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    {p.name?.trim() || `Project ${p.id}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={buildingId === "all" ? "all" : String(buildingId)}
              onValueChange={(v) =>
                onBuildingChange(v === "all" ? "all" : Number(v))
              }
              disabled={catalogPending || buildings.length === 0}
            >
              <SelectTrigger className="h-8 w-full rounded-md text-[13px]">
                <SelectValue placeholder="All buildings" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All buildings</SelectItem>
                {buildings.map((b) => (
                  <SelectItem key={b.id} value={String(b.id)}>
                    {b.name?.trim() || b.code?.trim() || `Building ${b.id}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </FilterGroup>
      ) : null}

      <FilterGroup title="Types">
        <FilterRow
          active={unitTypeId == null}
          onClick={() => onUnitTypeChange(undefined)}
        >
          All types
        </FilterRow>
        {unitTypes.map((ut) => {
          const id = ut.id!;
          return (
            <FilterRow
              key={id}
              active={unitTypeId === id}
              onClick={() => onUnitTypeChange(id)}
            >
              {unitTypeLabel(ut.type, id)}
            </FilterRow>
          );
        })}
      </FilterGroup>
    </div>
  );
}
