import { useMemo, useState } from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Button, Skeleton } from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import { prtyBuildingService } from "@property-management/shared/services/prty-building.service";
import { prtyCityService } from "@property-management/shared/services/prty-city.service";
import { prtyFloorService } from "@property-management/shared/services/prty-floor.service";
import { prtyProjectService } from "@property-management/shared/services/prty-project.service";
import type {
  FloorStatusDto,
  PrtyBuildingDto,
  PrtyCityDto,
  PrtyProjectDto,
} from "@property-management/shared/types/prty-api.types";
import { ExploreHubNav } from "@customer-app/features/explore/components/ExploreHubNav";
import { ExploreListToolbar } from "@customer-app/features/explore/components/ExploreListToolbar";
import {
  ExplorePillTabs,
  type ExplorePillTabDef,
} from "@customer-app/features/explore/components/ExplorePillTabs";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";


const FLOOR_STATUS_TABS: ExplorePillTabDef[] = [
  { value: "", label: "All" },
  { value: "ACTIVE", label: "Active", accentHex: "#15803d" },
  { value: "RESTRICTED", label: "Restricted", accentHex: "#7c3aed" },
  { value: "CLOSED", label: "Closed", accentHex: "#dc2626" },
];

function floorTitle(displayName: string | undefined, floorNumber: number | undefined) {
  const name = displayName?.trim();
  if (name) return name;
  if (floorNumber != null && Number.isFinite(floorNumber)) return `Floor ${floorNumber}`;
  return "Floor";
}

export function ExploreFloorsListPage() {  const [search, setSearch] = useState("");
  const [countryId, setCountryId] = useState<number | "all">("all");
  const [cityId, setCityId] = useState<number | "all">("all");
  const [status, setStatus] = useState<"" | FloorStatusDto>("");

  const floorsQ = useQuery({
    queryKey: customerKeys.explore.prtyFloorsAll(),
    queryFn: () => prtyFloorService.getAll(),
  });
  const buildingsQ = useQuery({
    queryKey: customerKeys.explore.prtyBuildingsAll(),
    queryFn: () => prtyBuildingService.getAll(),
  });
  const projectsQ = useQuery({
    queryKey: customerKeys.explore.prtyProjectsAll(),
    queryFn: () => prtyProjectService.getAll(),
  });
  const citiesQ = useQuery({
    queryKey: customerKeys.explore.prtyCitiesAll(),
    queryFn: () => prtyCityService.getAll(),
  });

  const buildingById = useMemo(() => {
    const m = new Map<number, PrtyBuildingDto>();
    for (const b of buildingsQ.data ?? []) {
      if (b.id != null) m.set(b.id, b);
    }
    return m;
  }, [buildingsQ.data]);

  const projectById = useMemo(() => {
    const m = new Map<number, PrtyProjectDto>();
    for (const p of projectsQ.data ?? []) {
      if (p.id != null) m.set(p.id, p);
    }
    return m;
  }, [projectsQ.data]);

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
    return (floorsQ.data ?? []).filter((floor) => {
      if (status && floor.status !== status) return false;
      const bid = floor.buildingId;
      const building = bid != null ? buildingById.get(bid) : undefined;
      const pid = building?.projectId;
      const project = pid != null ? projectById.get(pid) : undefined;
      const cid = project?.cityId;
      const city = cid != null ? cityById.get(cid) : undefined;
      const pCountryId = city?.countryId;
      if (countryId !== "all" && pCountryId !== countryId) return false;
      if (cityId !== "all" && cid !== cityId) return false;
      if (!q) return true;
      const title = floorTitle(floor.displayName, floor.floorNumber).toLowerCase();
      const bn = (building?.name?.trim() || building?.code || "").toLowerCase();
      const pn = project?.name?.trim().toLowerCase() ?? "";
      const cn = city?.name?.trim().toLowerCase() ?? "";
      const ctry = city?.countryName?.trim().toLowerCase() ?? "";
      return (
        title.includes(q) ||
        bn.includes(q) ||
        pn.includes(q) ||
        cn.includes(q) ||
        ctry.includes(q)
      );
    });
  }, [
    floorsQ.data,
    search,
    status,
    countryId,
    cityId,
    buildingById,
    projectById,
    cityById,
  ]);

  const loading =
    floorsQ.isPending ||
    buildingsQ.isPending ||
    projectsQ.isPending ||
    citiesQ.isPending;
  const err =
    (floorsQ.isError && floorsQ.error) ||
    (buildingsQ.isError && buildingsQ.error) ||
    (projectsQ.isError && projectsQ.error) ||
    (citiesQ.isError && citiesQ.error) ||
    null;
  const errorMessage = err ? extractApiErrorMessage(err) : null;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-8 sm:px-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Floors
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Open a floor to see every unit on that level.
        </p>
      </div>
      <ExploreHubNav />

      <ExploreListToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search floors, buildings, cities…"
        countries={countries}
        cities={cities}
        countryId={countryId}
        cityId={cityId}
        onCountryChange={setCountryId}
        onCityChange={setCityId}
      />

      <ExplorePillTabs
        tabs={FLOOR_STATUS_TABS}
        value={status}
        onChange={(v) => setStatus(v as "" | FloorStatusDto)}
        ariaLabel="Floor status"
      />

      {errorMessage && !loading ? (
        <p className="text-sm text-destructive">{errorMessage}</p>
      ) : null}

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground">No floors match your filters.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((floor) => {
            const id = floor.id;
            const bid = floor.buildingId;
            const building = bid != null ? buildingById.get(bid) : undefined;
            const pid = building?.projectId;
            const project = pid != null ? projectById.get(pid) : undefined;
            const cid = project?.cityId;
            const city = cid != null ? cityById.get(cid) : undefined;
            const loc = [city?.name, city?.countryName].filter(Boolean).join(", ");
            const title = floorTitle(floor.displayName, floor.floorNumber);
            const closed = floor.status === "CLOSED";
            const canOpen = typeof id === "number" && Number.isFinite(id) && !closed;
            return (
              <article
                key={id ?? `${bid}-${floor.floorNumber}-${title}`}
                className="flex flex-col rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5"
              >
                <p className="text-sm font-semibold text-foreground">{title}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Project: {project?.name?.trim() || building?.projectName || "—"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Building:{" "}
                  {building?.name?.trim() || building?.code?.trim() || floor.buildingCode || "—"}
                </p>
                {loc ? (
                  <p className="mt-1 text-xs text-muted-foreground">{loc}</p>
                ) : null}
                <p className="mt-2 text-xs text-muted-foreground">
                  Units: {floor.totalUnitCount ?? 0}
                  {floor.status ? (
                    <span className="ml-2 text-[10px] uppercase tracking-wide text-muted-foreground/90">
                      · {floor.status}
                    </span>
                  ) : null}
                </p>
                {canOpen ? (
                  <Button asChild size="sm" className="mt-3 w-full">
                    <Link to={appHref(`explore/floors/${id}`)}>
                      View units
                    </Link>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="mt-3 w-full"
                    disabled
                    title={
                      closed
                        ? "This floor is closed."
                        : "This floor cannot be opened."
                    }
                  >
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
