import { useMemo, useState } from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@repo/ui";
import { Search } from "lucide-react";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import { prtyCityService } from "@property-management/shared/services/prty-city.service";
import { prtyProjectService } from "@property-management/shared/services/prty-project.service";
import type {
  PrtyCityDto,
  ProjectStatusDto,
} from "@property-management/shared/types/prty-api.types";
import { ExploreHubNav } from "@customer-app/features/explore/components/ExploreHubNav";
import { ExploreListToolbar } from "@customer-app/features/explore/components/ExploreListToolbar";
import {
  ExplorePillTabs,
  type ExplorePillTabDef,
} from "@customer-app/features/explore/components/ExplorePillTabs";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";


const PROJECT_STATUS_TABS: ExplorePillTabDef[] = [
  { value: "", label: "All" },
  { value: "ACTIVE", label: "Active", accentHex: "#5f6e2e" },
  { value: "MAINTENANCE", label: "Maintenance", accentHex: "#c45f0a" },
  { value: "CLOSED", label: "Closed", accentHex: "#c41e3a" },
];

export function ExploreProjectsListPage() {  const [search, setSearch] = useState("");
  const [countryId, setCountryId] = useState<number | "all">("all");
  const [cityId, setCityId] = useState<number | "all">("all");
  const [status, setStatus] = useState<"" | ProjectStatusDto>("");

  const projectsQ = useQuery({
    queryKey: customerKeys.explore.prtyProjectsAll(),
    queryFn: () => prtyProjectService.getAll(),
  });
  const citiesQ = useQuery({
    queryKey: customerKeys.explore.prtyCitiesAll(),
    queryFn: () => prtyCityService.getAll(),
  });

  const cityById = useMemo(() => {
    const m = new Map<number, PrtyCityDto>();
    for (const c of citiesQ.data ?? []) {
      if (c.id != null) m.set(c.id, c);
    }
    return m;
  }, [citiesQ.data]);

  const countries = useMemo(() => {
    const m = new Map<number, string>();
    for (const c of citiesQ.data ?? []) {
      if (c.countryId != null && c.countryName) {
        m.set(c.countryId, c.countryName);
      }
    }
    return [...m.entries()]
      .map(([id, name]) => ({ id, name, countryId: id }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [citiesQ.data]);

  const cities = useMemo(() => {
    return (citiesQ.data ?? [])
      .filter((c) => c.id != null && c.name)
      .map((c) => ({
        id: c.id!,
        name: c.name!.trim(),
        countryId: c.countryId,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [citiesQ.data]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (projectsQ.data ?? []).filter((p) => {
      if (status && p.status !== status) return false;
      const cid = p.cityId;
      const city = cid != null ? cityById.get(cid) : undefined;
      const pCountryId = city?.countryId;
      if (countryId !== "all" && pCountryId !== countryId) return false;
      if (cityId !== "all" && cid !== cityId) return false;
      if (!q) return true;
      const name = p.name?.trim().toLowerCase() ?? "";
      const cn = city?.name?.trim().toLowerCase() ?? "";
      const ctry = city?.countryName?.trim().toLowerCase() ?? "";
      return name.includes(q) || cn.includes(q) || ctry.includes(q);
    });
  }, [projectsQ.data, search, status, countryId, cityId, cityById]);

  const loading = projectsQ.isPending || citiesQ.isPending;
  const err =
    (projectsQ.isError && projectsQ.error) ||
    (citiesQ.isError && citiesQ.error) ||
    null;
  const errorMessage = err ? extractApiErrorMessage(err) : null;

  const filterSummaryParts: string[] = [];
  if (countryId !== "all") {
    const n = countries.find((c) => c.id === countryId)?.name;
    if (n) filterSummaryParts.push(n);
  }
  if (cityId !== "all") {
    const n = cities.find((c) => c.id === cityId)?.name;
    if (n) filterSummaryParts.push(n);
  }
  if (search.trim()) filterSummaryParts.push(`“${search.trim()}”`);
  if (status) filterSummaryParts.push(status);

  const resultsSubtitle = loading
    ? "Fetching the latest list…"
    : filtered.length === 0
      ? "Try widening your search or status filter."
      : `${filtered.length} shown`;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
      <header className="flex flex-col gap-5 border-b border-border/70 pb-8 pt-1 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
        <div className="min-w-0 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
            Explore
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Projects
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
            Pick a project to see all units inside it.
          </p>
        </div>
        <div className="shrink-0 sm:pb-0.5">
          <ExploreHubNav className="sm:justify-end" />
        </div>
      </header>

      <div className="mt-8 lg:grid lg:grid-cols-[minmax(0,17.5rem)_1fr] lg:items-start lg:gap-10">
        <aside className="mb-8 space-y-4 lg:mb-0 lg:sticky lg:top-20 lg:z-1 lg:max-h-[calc(100dvh-5.5rem)] lg:overflow-y-auto lg:pr-1">
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
            <div className="border-b border-border/60 pb-4">
              <h2 className="text-sm font-semibold text-foreground">Find a project</h2>
              <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                Search by name or location, then refine with filters.
              </p>
            </div>
            <div className="mt-4">
              <ExploreListToolbar
                compact
                search={search}
                onSearchChange={setSearch}
                searchPlaceholder="Search projects, cities…"
                countries={countries}
                cities={cities}
                countryId={countryId}
                cityId={cityId}
                onCountryChange={setCountryId}
                onCityChange={setCityId}
              />
            </div>
          </div>
          {errorMessage && !loading ? (
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-destructive">
              {errorMessage}
            </div>
          ) : null}
        </aside>

        <div className="min-w-0 space-y-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Project directory
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">{resultsSubtitle}</p>
            {!loading && filterSummaryParts.length > 0 ? (
              <span className="mt-1 block text-[11px] text-muted-foreground/90">
                Filters: {filterSummaryParts.join(" · ")}
              </span>
            ) : null}
          </div>

          <div>
            <p className="mb-2 text-xs text-muted-foreground">Status</p>
            <ExplorePillTabs
              variant="chip"
              tabs={PROJECT_STATUS_TABS}
              value={status}
              onChange={(v) => setStatus(v as "" | ProjectStatusDto)}
              ariaLabel="Project status"
            />
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5"
                >
                  <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
                  <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-muted/60" />
                  <div className="mt-4 h-3 w-16 animate-pulse rounded bg-muted/40" />
                  <div className="mt-auto pt-4">
                    <div className="h-9 w-full animate-pulse rounded-lg bg-muted" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-muted/20 py-16 text-center">
              <div className="flex size-12 items-center justify-center rounded-xl bg-muted">
                <Search className="size-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">No projects found</p>
                <p className="mt-1 max-w-sm px-4 text-xs text-muted-foreground">
                  No projects match your filters.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((p) => {
                const id = p.id;
                const city = p.cityId != null ? cityById.get(p.cityId) : undefined;
                const loc = [city?.name, city?.countryName]
                  .filter(Boolean)
                  .join(", ");
                const canOpen = typeof id === "number" && Number.isFinite(id);
                return (
                  <article
                    key={id ?? p.name}
                    className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:border-border/80 hover:shadow-md"
                  >
                    <p className="text-base font-semibold text-foreground">
                      {p.name?.trim() || `Project ${id}`}
                    </p>
                    {loc ? (
                      <p className="mt-1 text-sm text-muted-foreground">{loc}</p>
                    ) : null}
                    {p.status ? (
                      <p className="mt-3 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        {p.status}
                      </p>
                    ) : null}
                    <div className="mt-auto pt-5">
                      {canOpen ? (
                        <Button
                          asChild
                          size="sm"
                          className="w-full gap-1 bg-primary text-primary-foreground hover:bg-primary/90"
                        >
                          <Link to={appHref(`explore/projects/${id}/units`)}>
                            View units
                          </Link>
                        </Button>
                      ) : (
                        <Button size="sm" className="w-full" disabled>
                          Unavailable
                        </Button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
