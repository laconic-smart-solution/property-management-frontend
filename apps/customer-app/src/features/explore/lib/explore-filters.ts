import type { PrtyCityDto } from "@property-management/shared/types/prty-api.types";

/** Country / city options for explore filter toolbars backed by /cities. */
export function exploreLocationOptionsFromCities(cities: PrtyCityDto[]): {
  countries: Array<{ id: number; name: string; countryId: number }>;
  cities: Array<{ id: number; name: string; countryId?: number }>;
} {
  const countryMap = new Map<number, string>();
  for (const c of cities) {
    if (c.countryId != null && c.countryName) {
      countryMap.set(c.countryId, c.countryName);
    }
  }
  const countries = [...countryMap.entries()]
    .map(([id, name]) => ({ id, name, countryId: id }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const cityRows = (cities ?? [])
    .filter((c) => c.id != null && c.name)
    .map((c) => ({
      id: c.id!,
      name: c.name!.trim(),
      countryId: c.countryId,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { countries, cities: cityRows };
}
