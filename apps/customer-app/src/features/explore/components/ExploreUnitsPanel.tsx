import type { CSSProperties } from "react";
import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Link } from "react-router-dom";
import {
  Button,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import type { PrtyUnitTypeDto } from "@property-management/shared/types/prty-api.types";
import { SpacePhotoPlaceholder } from "@customer-app/features/explore/components/SpacePhotoPlaceholder";
import type { CustomerExploreUnitsScope } from "@customer-app/features/explore/lib/customer-explore-unit-filter";
import { exploreLocationOptionsFromCities } from "@customer-app/features/explore/lib/explore-filters";
import {
  contrastForegroundForBg,
  exploreAccentPillStyle,
  parseHexColor,
} from "@customer-app/features/explore/lib/explore-pill-colors";
import { cn } from "@customer-app/lib/cn";
import {
  useExploreCatalogBundle,
  useExploreUnitThumbnailMap,
  useExploreUnitsInfinite,
} from "@customer-app/shared/queries/customer-explore.query";

function availabilityDot(a: "available" | "limited" | "unavailable") {
  switch (a) {
    case "available":
      return { label: "Available", dot: "bg-teal-500" };
    case "limited":
      return { label: "Limited", dot: "bg-orange-500" };
    default:
      return { label: "Unavailable", dot: "bg-red-500" };
  }
}

function unitTypePillStyle(
  ut: PrtyUnitTypeDto | null,
  active: boolean,
): CSSProperties | undefined {
  const raw = exploreAccentPillStyle(ut?.color?.trim(), active);
  if (!raw) return undefined;
  return {
    borderColor: raw.borderColor,
    backgroundColor: raw.backgroundColor,
    ...(raw.color ? { color: raw.color } : {}),
  };
}

type ExploreUnitsPanelProps = {
  scope?: CustomerExploreUnitsScope;
  emptyHint?: string;
};

export function ExploreUnitsPanel({
  scope,
  emptyHint = "No units match your filters.",
}: ExploreUnitsPanelProps) {
  const [searchDraft, setSearchDraft] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [countryId, setCountryId] = useState<number | "all">("all");
  const [cityId, setCityId] = useState<number | "all">("all");
  const [unitTypeId, setUnitTypeId] = useState<number | undefined>(undefined);

  useEffect(() => {
    const id = window.setTimeout(
      () => setDebouncedSearch(searchDraft.trim()),
      320,
    );
    return () => window.clearTimeout(id);
  }, [searchDraft]);

  const filters = useMemo(
    () => ({
      search: debouncedSearch,
      countryId,
      cityId,
      unitTypeId,
    }),
    [debouncedSearch, countryId, cityId, unitTypeId],
  );

  const catalog = useExploreCatalogBundle();
  const unitsQ = useExploreUnitsInfinite(filters, scope, {
    enabled: catalog.isSuccess,
  });

  const spaces = useMemo(
    () => unitsQ.data?.pages.flatMap((p) => p.spaces) ?? [],
    [unitsQ.data],
  );

  const unitIds = useMemo(() => spaces.map((s) => s.id), [spaces]);
  const thumbsQ = useExploreUnitThumbnailMap(unitIds);

  const { countries, cities } = useMemo(
    () => exploreLocationOptionsFromCities(catalog.data?.cities ?? []),
    [catalog.data?.cities],
  );

  const citiesForCountry = useMemo(() => {
    if (countryId === "all") return cities;
    return cities.filter((c) => c.countryId === countryId);
  }, [cities, countryId]);

  useEffect(() => {
    if (cityId === "all") return;
    const city = cities.find((c) => c.id === cityId);
    if (
      countryId !== "all" &&
      city?.countryId != null &&
      city.countryId !== countryId
    ) {
      setCityId("all");
    }
  }, [countryId, cityId, cities]);

  const sortedUnitTypes = useMemo(() => {
    return [...(catalog.data?.unitTypes ?? [])]
      .filter((t) => t.id != null)
      .sort((a, b) =>
        (a.type ?? "").localeCompare(b.type ?? "", undefined, {
          sensitivity: "base",
        }),
      );
  }, [catalog.data?.unitTypes]);

  const catalogError = catalog.isError ? catalog.error : null;
  const unitsError = unitsQ.isError ? unitsQ.error : null;
  const message =
    (catalogError && extractApiErrorMessage(catalogError)) ||
    (unitsError && extractApiErrorMessage(unitsError)) ||
    null;

  const loading =
    catalog.isPending || (unitsQ.isPending && spaces.length === 0);

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          placeholder="Search units, buildings, cities…"
          value={searchDraft}
          onChange={(e) => setSearchDraft(e.target.value)}
          className="h-12 w-full rounded-2xl border border-border bg-card pl-10 pr-4 text-sm shadow-sm outline-none ring-primary/30 placeholder:text-muted-foreground focus:ring-2"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Country</Label>
          <Select
            value={countryId === "all" ? "all" : String(countryId)}
            onValueChange={(v) => {
              setCountryId(v === "all" ? "all" : Number(v));
              setCityId("all");
            }}
            disabled={catalog.isPending}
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
            onValueChange={(v) => setCityId(v === "all" ? "all" : Number(v))}
            disabled={catalog.isPending || citiesForCountry.length === 0}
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

      <div
        className="-mx-1 flex gap-2 overflow-x-auto pb-1"
        role="tablist"
        aria-label="Unit type"
      >
        <button
          type="button"
          role="tab"
          aria-selected={unitTypeId == null}
          onClick={() => setUnitTypeId(undefined)}
          className={cn(
            "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
            unitTypeId == null
              ? "border-primary bg-primary/15 text-primary shadow-sm"
              : "border-border/90 bg-muted/40 text-muted-foreground hover:bg-muted/60",
          )}
        >
          All
        </button>
        {sortedUnitTypes.map((ut) => {
          const id = ut.id!;
          const active = unitTypeId === id;
          const style = unitTypePillStyle(ut, active);
          const hasAccent = Boolean(parseHexColor(ut.color?.trim()));
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setUnitTypeId(id)}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                !hasAccent &&
                  (active
                    ? "border-primary bg-primary/15 text-primary shadow-sm"
                    : "border-border/90 bg-muted/40 text-muted-foreground hover:bg-muted/60"),
                hasAccent && active && "shadow-sm",
                hasAccent && !active && "text-foreground",
              )}
              style={hasAccent ? style : undefined}
            >
              {ut.type?.trim() || `Type ${id}`}
            </button>
          );
        })}
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading units…</p>
      ) : message ? (
        <p className="text-sm text-destructive">{message}</p>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
        {spaces.map((u) => {
          const av = availabilityDot(u.availability);
          const thumb = thumbsQ.data?.[u.id];
          const badgeHex = parseHexColor(u.unitTypeColor);
          const badgeFg = badgeHex
            ? contrastForegroundForBg(badgeHex)
            : undefined;
          return (
            <article
              key={u.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
            >
              {thumb ? (
                <div className="aspect-3/2 w-full overflow-hidden bg-muted">
                  <img
                    src={thumb}
                    alt=""
                    className="size-full object-cover"
                  />
                </div>
              ) : (
                <SpacePhotoPlaceholder className="aspect-3/2 w-full rounded-none rounded-t-2xl" />
              )}
              <div className="flex flex-1 flex-col p-3">
                <h3 className="font-semibold leading-tight text-foreground">
                  {u.name}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {u.projectName} · {u.buildingName} · {u.floorLabel}
                </p>
                {u.cityName || u.countryName ? (
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {[u.cityName, u.countryName].filter(Boolean).join(", ")}
                  </p>
                ) : null}
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span
                    className="rounded-md px-1.5 py-0.5 font-medium"
                    style={
                      badgeHex
                        ? {
                            backgroundColor: `${badgeHex}33`,
                            color: badgeFg,
                          }
                        : { backgroundColor: "hsl(var(--secondary))" }
                    }
                  >
                    {u.type}
                  </span>
                  <span>👥 {u.capacity}</span>
                  <span>📐 {u.areaSqm} sqm</span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs">
                    <span className={cn("size-2 rounded-full", av.dot)} />
                    {av.label}
                  </span>
                  {u.availability === "unavailable" ? (
                    <Button size="sm" variant="secondary" disabled>
                      Book
                    </Button>
                  ) : (
                    <Button asChild size="sm" variant="default">
                      <Link to={`/explore/${u.id}`}>Book</Link>
                    </Button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {unitsQ.hasNextPage ? (
        <div className="flex justify-center pt-2">
          <Button
            type="button"
            variant="outline"
            className="min-w-40"
            disabled={unitsQ.isFetchingNextPage}
            onClick={() => void unitsQ.fetchNextPage()}
          >
            {unitsQ.isFetchingNextPage ? "Loading…" : "Load more"}
          </Button>
        </div>
      ) : null}

      {!loading && !message && spaces.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyHint}</p>
      ) : null}
    </div>
  );
}
