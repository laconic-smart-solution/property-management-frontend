import type { CSSProperties } from "react";
import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  MapPin,
  Search,
  Users,
  Ruler,
  ArrowRight,
  Map,
} from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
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
import { ExploreUnitImageFromStoredKey } from "@customer-app/features/explore/components/ExploreUnitImageFromStoredKey";
import { ExploreSpacePriceToolbar } from "@customer-app/features/explore/components/ExploreSpacePriceToolbar";
import { SpacePhotoPlaceholder } from "@customer-app/features/explore/components/SpacePhotoPlaceholder";
import {
  applyExploreSpacePriceFilters,
  exploreSpaceListPrice,
  isExploreSpacePriceFilterActive,
  priceFilterSummary,
  type ExploreSpacePriceFilter,
} from "@customer-app/features/explore/lib/explore-space-price";
import type {
  CustomerExploreListingMode,
  CustomerExploreUnitsScope,
} from "@customer-app/features/explore/lib/customer-explore-unit-filter";
import { exploreLocationOptionsFromCities } from "@customer-app/features/explore/lib/explore-filters";
import {
  exploreAccentPillStyle,
  parseHexColor,
} from "@customer-app/features/explore/lib/explore-pill-colors";
import { cn } from "@customer-app/lib/cn";
import {
  useExploreCatalogBundle,
  useExploreUnitThumbnailMap,
  useExploreUnitsInfinite,
} from "@customer-app/shared/queries/customer-explore.query";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";
import { RoomAvailabilityDisplay } from "@repo/analytics-reporting";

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

function parseListingMode(
  raw: string | null,
): CustomerExploreListingMode {
  return raw === "rent" ? "rent" : "book";
}

function placeLine(u: {
  buildingName: string;
  floorLabel: string;
  cityName: string;
}): string {
  return [u.buildingName, u.floorLabel, u.cityName]
    .map((s) => s?.trim())
    .filter(Boolean)
    .join(" · ");
}

/** Collapse Hot Desk / Hotdesk / spacing variants to one chip key. */
function normalizeUnitTypeKey(label: string): string {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

/** Display label for type chips — fix known typos we control. */
function displayUnitTypeLabel(raw: string | undefined, id: number): string {
  const t = (raw ?? "").trim() || `Type ${id}`;
  const key = normalizeUnitTypeKey(t);
  if (key === "hotdesk") return "Hot Desk";
  // Fix API typos like "Stardard" / "Stardard Desk"
  return t.replace(/\bStardard\b/gi, "Standard");
}

/** Dedupe catalog unit types by normalized label (e.g. Hot Desk once). */
function dedupeUnitTypesByLabel(types: PrtyUnitTypeDto[]): PrtyUnitTypeDto[] {
  const seen = new Set<string>();
  const out: PrtyUnitTypeDto[] = [];
  for (const ut of types) {
    if (ut.id == null) continue;
    const label = displayUnitTypeLabel(ut.type, ut.id);
    const key = normalizeUnitTypeKey(label);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ ...ut, type: label });
  }
  return out;
}

type ExploreUnitsPanelProps = {
  scope?: CustomerExploreUnitsScope;
  emptyHint?: string;
  /** Page chrome for Browse spaces (H1, mode). Off on scoped unit lists. */
  browseChrome?: boolean;
};

export function ExploreUnitsPanel({
  scope,
  emptyHint,
  browseChrome = false,
}: ExploreUnitsPanelProps) {
  const { orgHref } = useCustomerOrganization();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const listingMode = parseListingMode(searchParams.get("mode"));

  const [searchDraft, setSearchDraft] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [countryId, setCountryId] = useState<number | "all">("all");
  const [cityId, setCityId] = useState<number | "all">("all");
  const [projectId, setProjectId] = useState<number | "all">("all");
  const [buildingId, setBuildingId] = useState<number | "all">("all");
  const [unitTypeId, setUnitTypeId] = useState<number | undefined>(undefined);
  const [priceFilter, setPriceFilter] = useState<ExploreSpacePriceFilter>({
    sort: "relevance",
  });
  const [floorPlanOpen, setFloorPlanOpen] = useState(false);

  const resolvedEmptyHint =
    emptyHint ??
    (listingMode === "rent"
      ? "Try another city, clear price filters, or switch to Book."
      : "Try another city, clear price filters, or switch to Rent.");

  function setListingMode(mode: CustomerExploreListingMode) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (mode === "book") {
          next.delete("mode");
        } else {
          next.set("mode", "rent");
        }
        return next;
      },
      { replace: true },
    );
  }

  useEffect(() => {
    const id = window.setTimeout(
      () => setDebouncedSearch(searchDraft.trim()),
      320,
    );
    return () => window.clearTimeout(id);
  }, [searchDraft]);

  useEffect(() => {
    setPriceFilter({ sort: "relevance", min: undefined, max: undefined });
  }, [listingMode]);

  const filters = useMemo(
    () => ({
      search: debouncedSearch,
      countryId,
      cityId,
      unitTypeId,
      listingMode,
    }),
    [debouncedSearch, countryId, cityId, unitTypeId, listingMode],
  );

  const catalog = useExploreCatalogBundle();

  /** Page scope wins; otherwise apply compact-bar Project/Building filters. */
  const effectiveScope = useMemo((): CustomerExploreUnitsScope | undefined => {
    const fromBar: CustomerExploreUnitsScope = {};
    if (scope?.projectId == null && projectId !== "all") {
      fromBar.projectId = projectId;
    }
    if (scope?.buildingId == null && buildingId !== "all") {
      fromBar.buildingId = buildingId;
    }
    const merged: CustomerExploreUnitsScope = { ...fromBar, ...scope };
    if (
      merged.projectId == null &&
      merged.buildingId == null &&
      merged.floorId == null
    ) {
      return scope;
    }
    return merged;
  }, [scope, projectId, buildingId]);

  const unitsQ = useExploreUnitsInfinite(filters, effectiveScope, {
    enabled: catalog.isSuccess,
  });

  const loadedSpaces = useMemo(
    () => unitsQ.data?.pages.flatMap((p) => p.spaces) ?? [],
    [unitsQ.data],
  );

  const spaces = useMemo(
    () => applyExploreSpacePriceFilters(loadedSpaces, listingMode, priceFilter),
    [loadedSpaces, listingMode, priceFilter],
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

  const showProjectBuildingFilters =
    scope?.projectId == null &&
    scope?.buildingId == null &&
    scope?.floorId == null;

  const sortedProjects = useMemo(() => {
    return [...(catalog.data?.projects ?? [])]
      .filter((p) => p.id != null)
      .sort((a, b) =>
        (a.name ?? "").localeCompare(b.name ?? "", undefined, {
          sensitivity: "base",
        }),
      );
  }, [catalog.data?.projects]);

  const buildingsForProject = useMemo(() => {
    const all = [...(catalog.data?.buildings ?? [])].filter(
      (b) => b.id != null,
    );
    const filtered =
      projectId === "all"
        ? all
        : all.filter((b) => b.projectId === projectId);
    return filtered.sort((a, b) =>
      (a.name ?? a.code ?? "").localeCompare(b.name ?? b.code ?? "", undefined, {
        sensitivity: "base",
      }),
    );
  }, [catalog.data?.buildings, projectId]);

  useEffect(() => {
    if (buildingId === "all") return;
    const stillValid = buildingsForProject.some((b) => b.id === buildingId);
    if (!stillValid) setBuildingId("all");
  }, [buildingId, buildingsForProject]);

  const sortedUnitTypes = useMemo(() => {
    return dedupeUnitTypesByLabel(
      [...(catalog.data?.unitTypes ?? [])].sort((a, b) =>
        (a.type ?? "").localeCompare(b.type ?? "", undefined, {
          sensitivity: "base",
        }),
      ),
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

  const filtersActive =
    countryId !== "all" ||
    cityId !== "all" ||
    projectId !== "all" ||
    buildingId !== "all" ||
    unitTypeId != null ||
    Boolean(debouncedSearch) ||
    isExploreSpacePriceFilterActive(priceFilter);

  function clearFilters() {
    setSearchDraft("");
    setDebouncedSearch("");
    setCountryId("all");
    setCityId("all");
    setProjectId("all");
    setBuildingId("all");
    setUnitTypeId(undefined);
    setPriceFilter({ sort: "relevance", min: undefined, max: undefined });
  }

  const resultCountLabel = loading
    ? "…"
    : `${spaces.length} space${spaces.length === 1 ? "" : "s"}`;

  const resultsHeading =
    listingMode === "book" ? "Bookable spaces" : "Rentable spaces";

  const modeHint =
    listingMode === "book"
      ? "Hourly bookings · prices shown per hour"
      : "Lease-style rentals · prices shown per month";

  return (
    <div className="space-y-5">
      {browseChrome ? (
        <header className="flex flex-col gap-4 pt-4 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Browse spaces
              </h1>
              <span className="text-sm text-muted-foreground">
                {resultCountLabel}
              </span>
            </div>
            <p className="max-w-xl text-sm text-muted-foreground">
              Find a desk, room, or office to book by the hour or rent monthly.
            </p>
          </div>

          <div className="shrink-0 sm:pt-1">
            <div
              className="inline-flex rounded-xl bg-muted/60 p-1"
              role="tablist"
              aria-label="Listing mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={listingMode === "book"}
                onClick={() => setListingMode("book")}
                className={cn(
                  "rounded-lg px-4 py-2 text-sm font-semibold transition-all",
                  listingMode === "book"
                    ? "bg-card text-foreground shadow-sm ring-1 ring-border/80"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Book
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={listingMode === "rent"}
                onClick={() => setListingMode("rent")}
                className={cn(
                  "rounded-lg px-4 py-2 text-sm font-semibold transition-all",
                  listingMode === "rent"
                    ? "bg-card text-foreground shadow-sm ring-1 ring-border/80"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Rent
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-muted-foreground sm:text-right">
              {modeHint}
            </p>
          </div>
        </header>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div
            className="inline-flex rounded-xl bg-muted/60 p-1"
            role="tablist"
            aria-label="Listing mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={listingMode === "book"}
              onClick={() => setListingMode("book")}
              className={cn(
                "rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all",
                listingMode === "book"
                  ? "bg-card text-foreground shadow-sm ring-1 ring-border/80"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Book
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={listingMode === "rent"}
              onClick={() => setListingMode("rent")}
              className={cn(
                "rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all",
                listingMode === "rent"
                  ? "bg-card text-foreground shadow-sm ring-1 ring-border/80"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Rent
            </button>
          </div>
        </div>
      )}

      {/* Compact horizontal filter bar — sticky under SiteHeader (h-16) on lg+ */}
      <section
        className={cn(
          "rounded-2xl border border-border bg-card/95 p-3 shadow-sm backdrop-blur-md sm:p-4",
          "lg:sticky lg:top-20 lg:z-40",
        )}
      >
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-end lg:gap-3">
            <div className="min-w-0 flex-1 space-y-1.5 lg:min-w-[12rem]">
              <Label
                htmlFor="explore-unit-search"
                className="text-xs text-muted-foreground"
              >
                Search
              </Label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="explore-unit-search"
                  type="search"
                  placeholder="Name, building, city…"
                  value={searchDraft}
                  onChange={(e) => setSearchDraft(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm outline-none ring-primary/25 placeholder:text-muted-foreground focus:ring-2"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:max-w-md lg:w-[18rem] lg:shrink-0">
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
                  <SelectTrigger className="h-10 w-full rounded-xl">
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
                  onValueChange={(v) =>
                    setCityId(v === "all" ? "all" : Number(v))
                  }
                  disabled={catalog.isPending || citiesForCountry.length === 0}
                >
                  <SelectTrigger className="h-10 w-full rounded-xl">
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

            {showProjectBuildingFilters ? (
              <div className="grid grid-cols-2 gap-3 sm:max-w-md lg:w-[18rem] lg:shrink-0">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Project</Label>
                  <Select
                    value={projectId === "all" ? "all" : String(projectId)}
                    onValueChange={(v) => {
                      setProjectId(v === "all" ? "all" : Number(v));
                      setBuildingId("all");
                    }}
                    disabled={catalog.isPending}
                  >
                    <SelectTrigger className="h-10 w-full rounded-xl">
                      <SelectValue placeholder="All projects" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All projects</SelectItem>
                      {sortedProjects.map((p) => (
                        <SelectItem key={p.id} value={String(p.id)}>
                          {p.name?.trim() || `Project ${p.id}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Building</Label>
                  <Select
                    value={buildingId === "all" ? "all" : String(buildingId)}
                    onValueChange={(v) =>
                      setBuildingId(v === "all" ? "all" : Number(v))
                    }
                    disabled={
                      catalog.isPending || buildingsForProject.length === 0
                    }
                  >
                    <SelectTrigger className="h-10 w-full rounded-xl">
                      <SelectValue placeholder="All buildings" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All buildings</SelectItem>
                      {buildingsForProject.map((b) => (
                        <SelectItem key={b.id} value={String(b.id)}>
                          {b.name?.trim() || b.code?.trim() || `Building ${b.id}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            ) : null}

            <ExploreSpacePriceToolbar
              listingMode={listingMode}
              filter={priceFilter}
              onFilterChange={setPriceFilter}
              className="lg:shrink-0 lg:pb-0.5"
            />
          </div>

          <div>
            <Label className="sr-only">Unit type</Label>
            <div
              className="flex flex-wrap gap-1.5"
              role="tablist"
              aria-label="Unit type"
            >
              <button
                type="button"
                role="tab"
                aria-selected={unitTypeId == null}
                onClick={() => setUnitTypeId(undefined)}
                className={cn(
                  "rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                  unitTypeId == null
                    ? "border-primary bg-primary/12 text-primary shadow-sm"
                    : "border-transparent bg-muted/50 text-muted-foreground hover:bg-muted",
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
                      "rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                      !hasAccent &&
                        (active
                          ? "border-primary bg-primary/12 text-primary shadow-sm"
                          : "border-transparent bg-muted/50 text-muted-foreground hover:bg-muted"),
                      hasAccent && active && "shadow-sm",
                      hasAccent && !active && "text-foreground",
                    )}
                    style={hasAccent ? style : undefined}
                  >
                    {displayUnitTypeLabel(ut.type, id)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {message ? (
          <div className="mt-3 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-destructive">
            {message}
          </div>
        ) : null}
      </section>

      {/* Results grid — hero */}
      <section className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              {resultsHeading}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {loading
                ? "Fetching the latest list…"
                : `Showing ${spaces.length} of ${loadedSpaces.length} · ${
                    listingMode === "book" ? "Book" : "Rent"
                  } mode`}
              {!loading && priceFilterSummary(priceFilter, listingMode) ? (
                <span className="text-muted-foreground/90">
                  {" "}
                  · {priceFilterSummary(priceFilter, listingMode)}
                </span>
              ) : null}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
              >
                <div className="aspect-4/3 w-full animate-pulse bg-muted" />
                <div className="space-y-2.5 p-4">
                  <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-full animate-pulse rounded bg-muted/60" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-muted/40" />
                  <div className="flex items-center justify-between border-t border-border/60 pt-3">
                    <div className="h-4 w-16 animate-pulse rounded bg-muted" />
                    <div className="h-9 w-24 animate-pulse rounded-lg bg-muted" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {spaces.map((u) => {
                const av = availabilityDot(u.availability);
                const thumbKey = thumbsQ.data?.[u.id];
                const badgeHex = parseHexColor(u.unitTypeColor);
                const isUnavailable = u.availability === "unavailable";
                const place = placeLine(u);

                return (
                  <Link
                    key={u.id}
                    to={orgHref(`explore/${u.id}`)}
                    className={cn(
                      "group relative flex flex-col overflow-hidden rounded-2xl border bg-card shadow-sm transition-all",
                      isUnavailable
                        ? "border-border opacity-75"
                        : "border-border hover:border-border/80 hover:shadow-md",
                    )}
                  >
                    <div className="relative aspect-4/3 w-full overflow-hidden bg-muted">
                      {thumbKey ? (
                        <ExploreUnitImageFromStoredKey
                          storedKey={thumbKey}
                          alt={u.name}
                          className="size-full"
                          imgClassName={cn(
                            "size-full object-cover transition-transform duration-300",
                            !isUnavailable && "group-hover:scale-105",
                          )}
                        />
                      ) : (
                        <SpacePhotoPlaceholder
                          className="size-full rounded-none"
                          title={u.name}
                        />
                      )}

                      <div className="absolute left-2.5 top-2.5">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] font-semibold backdrop-blur-sm",
                            u.availability === "available"
                              ? "bg-emerald-500/90 text-white"
                              : u.availability === "limited"
                                ? "bg-amber-500/90 text-white"
                                : "bg-stone-800/70 text-white",
                          )}
                        >
                          <span
                            className={cn(
                              "size-1.5 rounded-full",
                              u.availability === "unavailable"
                                ? "bg-stone-400"
                                : "bg-white",
                            )}
                          />
                          {av.label}
                        </span>
                      </div>

                      <div className="absolute right-2.5 top-2.5">
                        <span
                          className="rounded-md px-2 py-1 text-[10px] font-semibold backdrop-blur-sm"
                          style={
                            badgeHex
                              ? {
                                  backgroundColor: `${badgeHex}CC`,
                                  color: "#fff",
                                }
                              : {
                                  backgroundColor: "rgba(28, 25, 23, 0.6)",
                                  color: "#fff",
                                }
                          }
                        >
                          {u.type?.replace(/_/g, " ")}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col p-4">
                      <h3 className="text-sm font-semibold leading-snug text-foreground line-clamp-1">
                        {u.name}
                      </h3>

                      {place ? (
                        <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground line-clamp-1">
                          <MapPin className="size-3 shrink-0" />
                          {place}
                        </p>
                      ) : null}

                      <div className="mt-3 flex items-center gap-3">
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Users className="size-3 text-muted-foreground/70" />
                          {u.capacity}
                        </span>
                        <span className="text-border">·</span>
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Ruler className="size-3 text-muted-foreground/70" />
                          {u.areaSqm} sqm
                        </span>
                      </div>

                      {listingMode === "rent" &&
                      u.virtualOffice &&
                      u.virtualOfficeMaxSlots != null ? (
                        <p className="mt-2 text-xs font-medium text-muted-foreground">
                          Virtual office:{" "}
                          <span className="text-foreground">
                            {u.virtualOfficeAvailableSlots ?? 0}
                          </span>{" "}
                          of {u.virtualOfficeMaxSlots} available
                        </p>
                      ) : null}

                      <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/60 pt-3">
                        <div className="min-w-0">
                          {listingMode === "rent" ? (
                            exploreSpaceListPrice(u, "rent") != null ? (
                              <p className="text-sm font-semibold text-foreground">
                                ฿
                                {exploreSpaceListPrice(
                                  u,
                                  "rent",
                                )!.toLocaleString()}
                                <span className="text-[10px] font-normal text-muted-foreground">
                                  {" "}
                                  /month
                                </span>
                              </p>
                            ) : (
                              <p className="text-xs font-medium text-muted-foreground">
                                Lease · see details for terms
                              </p>
                            )
                          ) : exploreSpaceListPrice(u, "book") != null ? (
                            <p className="text-sm font-semibold text-foreground">
                              ฿
                              {exploreSpaceListPrice(
                                u,
                                "book",
                              )!.toLocaleString()}
                              <span className="text-[10px] font-normal text-muted-foreground">
                                {" "}
                                /hr
                              </span>
                            </p>
                          ) : (
                            <p className="text-xs text-muted-foreground">
                              View pricing
                            </p>
                          )}
                        </div>

                        {isUnavailable ? (
                          <span className="rounded-lg bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground">
                            Unavailable
                          </span>
                        ) : (
                          <span className="inline-flex h-8 items-center gap-1 rounded-md bg-[#E7AE59] px-3 text-xs font-medium text-white group-hover:bg-[#D49A42]">
                            {listingMode === "rent" ? "Rent" : "Book"}
                            <ArrowRight className="size-3" />
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>

            {!loading && !message && spaces.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-muted/20 py-14 text-center">
                <div className="flex size-12 items-center justify-center rounded-xl bg-muted">
                  <Search className="size-5 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    No spaces match
                  </p>
                  <p className="mt-1 max-w-sm px-4 text-xs text-muted-foreground">
                    {resolvedEmptyHint}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {filtersActive ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-xl"
                      onClick={clearFilters}
                    >
                      Clear filters
                    </Button>
                  ) : null}
                  {listingMode === "rent" ? (
                    <Button
                      type="button"
                      size="sm"
                      className="rounded-xl bg-[#E7AE59] text-white hover:bg-[#D49A42]"
                      onClick={() => setListingMode("book")}
                    >
                      Switch to Book
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      className="rounded-xl bg-[#E7AE59] text-white hover:bg-[#D49A42]"
                      onClick={() => setListingMode("rent")}
                    >
                      Switch to Rent
                    </Button>
                  )}
                </div>
              </div>
            ) : null}

            {!loading && unitsQ.hasNextPage ? (
              <div className="flex justify-center pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="min-w-44 rounded-xl"
                  disabled={unitsQ.isFetchingNextPage}
                  onClick={() => void unitsQ.fetchNextPage()}
                >
                  {unitsQ.isFetchingNextPage ? "Loading…" : "Load more spaces"}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </section>

      {/* Floor plan — demoted below results */}
      <section className="rounded-2xl border border-border/70 bg-muted/15">
        <button
          type="button"
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left sm:px-5"
          aria-expanded={floorPlanOpen}
          onClick={() => setFloorPlanOpen((o) => !o)}
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <Map className="size-4" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-foreground">
                Floor plan
              </span>
              <span className="block text-[11px] text-muted-foreground">
                Optional map view · not required to browse spaces
              </span>
            </span>
          </span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform",
              floorPlanOpen && "rotate-180",
            )}
            aria-hidden
          />
        </button>

        {floorPlanOpen ? (
          <div className="space-y-3 border-t border-border/60 px-3 pb-4 pt-3 sm:px-4">
            <div className="overflow-hidden rounded-xl border border-border/60 bg-card">
              <RoomAvailabilityDisplay
                className="h-auto w-full"
                height={280}
                showCalendar={false}
                onSelectRoom={(room) => {
                  if (room.unitId == null) return;
                  navigate(orgHref(`explore/${room.unitId}`));
                }}
              />
            </div>
            <div className="flex flex-wrap gap-2 px-1">
              <Button asChild variant="outline" size="sm" className="rounded-xl">
                <Link to={orgHref("explore/floors")}>Browse floors</Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 border-t border-border/40 px-4 py-2.5 sm:px-5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 rounded-lg px-2 text-xs text-muted-foreground"
              onClick={() => setFloorPlanOpen(true)}
            >
              View floor plan
            </Button>
            <span className="text-muted-foreground/40" aria-hidden>
              ·
            </span>
            <Link
              to={orgHref("explore/floors")}
              className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
            >
              Floors
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
