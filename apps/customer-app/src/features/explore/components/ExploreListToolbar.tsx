import { Search } from "lucide-react";
import { Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@repo/ui";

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
}: ExploreListToolbarProps) {
  const citiesForCountry =
    countryId === "all"
      ? cities
      : cities.filter((c) => c.countryId === countryId);

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          placeholder={searchPlaceholder}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="h-12 w-full rounded-2xl border border-border bg-card pl-10 pr-4 text-sm shadow-sm outline-none ring-primary/30 placeholder:text-muted-foreground focus:ring-2"
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Country</Label>
          <Select
            value={countryId === "all" ? "all" : String(countryId)}
            onValueChange={(v) => {
              onCountryChange(v === "all" ? "all" : Number(v));
              onCityChange("all");
            }}
          >
            <SelectTrigger className="w-full">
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
            <SelectTrigger className="w-full">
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
