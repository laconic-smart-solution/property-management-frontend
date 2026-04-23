import { Search } from "lucide-react";
import {
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui";
import { cn } from "@customer-app/lib/cn";

export type ExploreLocationOption = {
  id: number;
  name: string;
  countryId?: number;
};

type ExploreListToolbarProps = {
  search: string;
  onSearchChange: (v: string) => void;
  searchPlaceholder: string;
  countries: ExploreLocationOption[];
  cities: ExploreLocationOption[];
  countryId: number | "all";
  cityId: number | "all";
  onCountryChange: (v: number | "all") => void;
  onCityChange: (v: number | "all") => void;
  /** Tighter controls to match the Browse units filter card. */
  compact?: boolean;
  className?: string;
};

export function ExploreListToolbar({
  search,
  onSearchChange,
  searchPlaceholder,
  countries,
  cities,
  countryId,
  cityId,
  onCountryChange,
  onCityChange,
  compact = false,
  className,
}: ExploreListToolbarProps) {
  const citiesForCountry =
    countryId === "all"
      ? cities
      : cities.filter((c) => c.countryId === countryId);

  return (
    <div className={cn("space-y-4", className)}>
      <div className="space-y-1.5">
        <Label
          htmlFor="explore-list-search"
          className="text-xs text-muted-foreground"
        >
          Search
        </Label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            id="explore-list-search"
            type="search"
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className={cn(
              "w-full border border-border text-sm outline-none placeholder:text-muted-foreground focus:ring-2",
              compact
                ? "h-10 rounded-xl bg-background pl-9 pr-3 ring-primary/25"
                : "h-12 rounded-2xl bg-card pl-10 pr-4 shadow-sm ring-primary/30",
            )}
          />
        </div>
      </div>
      <div className="grid gap-3">
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Country</Label>
          <Select
            value={countryId === "all" ? "all" : String(countryId)}
            onValueChange={(v) => {
              onCountryChange(v === "all" ? "all" : Number(v));
              onCityChange("all");
            }}
          >
            <SelectTrigger
              className={cn("w-full", compact && "h-10 rounded-xl")}
            >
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
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">City</Label>
          <Select
            value={cityId === "all" ? "all" : String(cityId)}
            onValueChange={(v) => onCityChange(v === "all" ? "all" : Number(v))}
            disabled={citiesForCountry.length === 0}
          >
            <SelectTrigger
              className={cn("w-full", compact && "h-10 rounded-xl")}
            >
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
      </div>
    </div>
  );
}
