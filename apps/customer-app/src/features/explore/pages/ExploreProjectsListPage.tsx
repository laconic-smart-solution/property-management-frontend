import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Button, Skeleton } from "@repo/ui";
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

export function ExploreProjectsListPage() {
  const [search, setSearch] = useState("");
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

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-8 sm:px-6 min-h-screen">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Projects
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pick a project to see all units inside it.
        </p>
      </div>
      <ExploreHubNav />

      <ExploreListToolbar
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

      <ExplorePillTabs
        tabs={PROJECT_STATUS_TABS}
        value={status}
        onChange={(v) => setStatus(v as "" | ProjectStatusDto)}
        ariaLabel="Project status"
      />

      {errorMessage && !loading ? (
        <p className="text-sm text-destructive">{errorMessage}</p>
      ) : null}

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No projects match your filters.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
                className="flex flex-col rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5"
              >
                <p className="text-sm font-semibold text-foreground">
                  {p.name?.trim() || `Project ${id}`}
                </p>
                {loc ? (
                  <p className="mt-1 text-xs text-muted-foreground">{loc}</p>
                ) : null}
                {p.status ? (
                  <p className="mt-2 text-[10px] uppercase tracking-wide text-muted-foreground">
                    {p.status}
                  </p>
                ) : null}
                {canOpen ? (
                  <Button asChild size="sm" className="mt-3 w-full">
                    <Link to={`/explore/projects/${id}/units`}>View units</Link>
                  </Button>
                ) : (
                  <Button size="sm" className="mt-3 w-full" disabled>
                    Unavailable
                  </Button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
