import type { CSSProperties } from "react";
import { useEffect, useMemo, useState } from "react";
import { MapPin, Search, Users, Ruler, ArrowRight } from "lucide-react";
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
import type {
  CustomerExploreListingMode,
  CustomerExploreUnitsScope,
} from "@customer-app/features/explore/lib/customer-explore-unit-filter";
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
  emptyHint,
}: ExploreUnitsPanelProps) {
  const [listingMode, setListingMode] =
    useState<CustomerExploreListingMode>("book");
  const [searchDraft, setSearchDraft] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [countryId, setCountryId] = useState<number | "all">("all");
  const [cityId, setCityId] = useState<number | "all">("all");
  const [unitTypeId, setUnitTypeId] = useState<number | undefined>(undefined);

  const resolvedEmptyHint =
    emptyHint ??
    (listingMode === "rent"
      ? "No rentable spaces match your filters."
      : "No bookable spaces match your filters.");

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
      listingMode,
    }),
    [debouncedSearch, countryId, cityId, unitTypeId, listingMode],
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
    <div className="space-y-4 min-h-screen">
      <div
        className="flex rounded-2xl border border-border bg-muted/30 p-1 shadow-sm"
        role="tablist"
        aria-label="How you want to use a space"
      >
        <button
          type="button"
          role="tab"
          aria-selected={listingMode === "book"}
          onClick={() => setListingMode("book")}
          className={cn(
            "flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors",
            listingMode === "book"
              ? "bg-card text-foreground shadow-sm ring-1 ring-border"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          Book
          <span className="mt-0.5 block text-[11px] font-normal text-muted-foreground">
            Reserve by the hour
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={listingMode === "rent"}
          onClick={() => setListingMode("rent")}
          className={cn(
            "flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors",
            listingMode === "rent"
              ? "bg-card text-foreground shadow-sm ring-1 ring-border"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          Rent
          <span className="mt-0.5 block text-[11px] font-normal text-muted-foreground">
            Lease-style spaces
          </span>
        </button>
      </div>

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
          const isUnavailable = u.availability === "unavailable";

          return (
            <article
              key={u.id}
              className={cn(
                "group relative flex flex-col overflow-hidden rounded-2xl border bg-card shadow-sm transition-all",
                isUnavailable
                  ? "border-border opacity-75"
                  : "border-border hover:border-border/80 hover:shadow-md",
              )}
            >
              {/* ── Image area ───────────────────────────────── */}
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
                {thumb ? (
                  <img
                    src={thumb}
                    alt={u.name}
                    loading="lazy"
                    className={cn(
                      "size-full object-cover transition-transform duration-300",
                      !isUnavailable && "group-hover:scale-105",
                    )}
                  />
                ) : (
                  <SpacePhotoPlaceholder className="size-full rounded-none" />
                )}

                {/* Availability + Book / Rent — top left */}
                <div className="absolute left-2.5 top-2.5 flex flex-wrap items-center gap-1.5">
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
                        u.availability === "available"
                          ? "bg-white"
                          : u.availability === "limited"
                            ? "bg-white"
                            : "bg-stone-400",
                      )}
                    />
                    {av.label}
                  </span>
                  <span className="rounded-full bg-stone-900/75 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white backdrop-blur-sm">
                    {u.usageKind === "rent" ? "Rent" : "Book"}
                  </span>
                </div>

                {/* Unit type badge — top right */}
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

              {/* ── Content area ─────────────────────────────── */}
              <div className="flex flex-1 flex-col p-3.5">
                {/* Title */}
                <h3 className="text-sm font-semibold leading-snug text-foreground line-clamp-1">
                  {u.name}
                </h3>

                {/* Location */}
                <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground line-clamp-1">
                  <MapPin className="size-3 shrink-0" />
                  {[u.projectName, u.buildingName, u.floorLabel]
                    .filter(Boolean)
                    .join(" · ")}
                </p>

                {/* City / country (if available) */}
                {u.cityName || u.countryName ? (
                  <p className="mt-0.5 pl-4 text-[10px] text-muted-foreground/70">
                    {[u.cityName, u.countryName].filter(Boolean).join(", ")}
                  </p>
                ) : null}

                {/* Stats row */}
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

                {/* Bottom action row */}
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/60 pt-3 mt-3">
                  {/* Price hint (if available from the API later) */}
                  <div className="min-w-0">
                    {u.pricePerMinute ? (
                      <p className="text-sm font-semibold text-foreground">
                        ฿{(u.pricePerMinute * 60).toLocaleString()}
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
                    <Button
                      asChild
                      size="sm"
                      className="gap-1 bg-[#E7AE59] text-white hover:bg-[#D49A42]"
                    >
                      <Link to={`/explore/${u.id}`}>
                        {listingMode === "rent" ? "View space" : "Book"}
                        <ArrowRight className="size-3" />
                      </Link>
                    </Button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card"
            >
              <div className="aspect-[4/3] w-full animate-pulse bg-muted" />
              <div className="space-y-2.5 p-3.5">
                <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
                <div className="h-3 w-full animate-pulse rounded bg-muted/60" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-muted/40" />
                <div className="flex items-center justify-between border-t border-border/60 pt-3">
                  <div className="h-4 w-16 animate-pulse rounded bg-muted" />
                  <div className="h-8 w-16 animate-pulse rounded-lg bg-muted" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {!loading && !message && spaces.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-muted">
            <Search className="size-5 text-muted-foreground" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">
              No spaces found
            </p>
            <p className="mt-1 max-w-xs text-xs text-muted-foreground">
              {resolvedEmptyHint}
            </p>
          </div>
        </div>
      ) : null}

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

    </div>
  );
}
