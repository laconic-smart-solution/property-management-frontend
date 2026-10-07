import { useEffect, useMemo, useState } from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import {
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
} from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import type {
  FloorStatusDto,
  PrtyBuildingDto,
  PrtyFloorDto,
} from "@property-management/shared/types/prty-api.types";
import {
  customerFloorPageSize,
  useCustomerBuildingsBrief,
  useCustomerFloorsInfinite,
} from "@customer-app/shared/queries/customer-floor-page.query";


const STATUS_OPTIONS: Array<{ value: FloorStatusDto; label: string }> = [
  { value: "ACTIVE", label: "Active" },
  { value: "RESTRICTED", label: "Restricted" },
  { value: "CLOSED", label: "Closed" },
];

function floorTitle(floor: PrtyFloorDto): string {
  const name = floor.displayName?.trim();
  if (name) return name;
  const n = floor.floorNumber;
  return n != null && Number.isFinite(n) ? `Floor ${n}` : "Floor";
}

function buildingLabel(
  buildingsById: Map<number, PrtyBuildingDto>,
  floor: PrtyFloorDto,
): { project: string; building: string } {
  const bid = floor.buildingId ?? 0;
  const b = buildingsById.get(bid);
  return {
    project: b?.projectName?.trim() || "—",
    building: b?.name?.trim() || b?.code?.trim() || floor.buildingCode || "—",
  };
}

export function FloorListPage() {  const [searchDraft, setSearchDraft] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [buildingId, setBuildingId] = useState<number | undefined>(undefined);
  const [status, setStatus] = useState<FloorStatusDto | "">("");

  useEffect(() => {
    const id = window.setTimeout(
      () => setDebouncedSearch(searchDraft.trim()),
      320,
    );
    return () => window.clearTimeout(id);
  }, [searchDraft]);

  const floorsQuery = useCustomerFloorsInfinite(
    {
      search: debouncedSearch,
      buildingId,
      status,
    },
    customerFloorPageSize,
  );

  const buildingsQuery = useCustomerBuildingsBrief();

  const buildingsById = useMemo(() => {
    const rows = buildingsQuery.data ?? [];
    return new Map(rows.map((b) => [b.id ?? 0, b]));
  }, [buildingsQuery.data]);

  const floors = useMemo(
    () => floorsQuery.data?.pages.flatMap((p) => p.data) ?? [],
    [floorsQuery.data],
  );

  const initialLoading = floorsQuery.isPending && floors.length === 0;
  const errorMessage = floorsQuery.isError
    ? extractApiErrorMessage(floorsQuery.error)
    : null;

  if (errorMessage && floors.length === 0 && !initialLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
        <p className="text-sm text-destructive">{errorMessage}</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void floorsQuery.refetch()}
        >
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto space-y-6 pb-8">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Select floor
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose a floor to browse bookable units. Search by name or narrow by
          building and status.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
        <div className="flex min-w-0 flex-nowrap items-end gap-3">
          <div className="min-w-0 flex-1 space-y-1.5">
            <Label
              htmlFor="floor-list-search"
              className="text-xs text-muted-foreground"
            >
              Search
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="floor-list-search"
                type="search"
                value={searchDraft}
                onChange={(e) => setSearchDraft(e.target.value)}
                placeholder="Search by floor name…"
                className="min-w-0 pl-9"
              />
            </div>
          </div>

          <div className="w-40 shrink-0 space-y-1.5">
            <Label className="text-xs text-muted-foreground">Building</Label>
            <Select
              value={buildingId != null ? String(buildingId) : "all"}
              onValueChange={(v) =>
                setBuildingId(v === "all" ? undefined : Number(v))
              }
              disabled={buildingsQuery.isPending}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="All buildings" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All buildings</SelectItem>
                {(buildingsQuery.data ?? [])
                  .filter((b) => b.id != null)
                  .map((b) => (
                    <SelectItem key={b.id} value={String(b.id)}>
                      {b.name?.trim() || b.code || `Building ${b.id}`}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          <div className="w-36 shrink-0 space-y-1.5">
            <Label className="text-xs text-muted-foreground">Status</Label>
            <Select
              value={status === "" ? "all" : status}
              onValueChange={(v) =>
                setStatus(v === "all" ? "" : (v as FloorStatusDto))
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Any status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any status</SelectItem>
                {STATUS_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {initialLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-36 rounded-2xl" />
          ))}
        </div>
      ) : floors.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground shadow-sm">
          No floors match your filters. Try clearing search or filters.
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {floors.map((floor) => {
              const id = floor.id;
              const { project, building } = buildingLabel(buildingsById, floor);
              const title = floorTitle(floor);
              const units = floor.totalUnitCount ?? 0;
              const closed = floor.status === "CLOSED";
              const canOpen =
                typeof id === "number" && Number.isFinite(id) && !closed;

              return (
                <article
                  key={
                    id ?? `${floor.buildingId}-${floor.floorNumber}-${title}`
                  }
                  className="flex flex-col rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5"
                >
                  <p className="text-sm font-semibold text-foreground">
                    {title}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Project: {project}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Building: {building}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Units: {units}
                    {floor.status ? (
                      <span className="ml-2 text-[10px] uppercase tracking-wide text-muted-foreground/90">
                        · {floor.status}
                      </span>
                    ) : null}
                  </p>
                  {canOpen ? (
                    <Button asChild size="sm" className="mt-3 w-full">
                      <Link to={appHref(`explore/floors/${id}`)}>Open floor</Link>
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
                          ? "This floor is closed and cannot be opened."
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

          {floorsQuery.hasNextPage ? (
            <div className="flex justify-center pt-2">
              <Button
                type="button"
                variant="outline"
                className="min-w-40"
                disabled={floorsQuery.isFetchingNextPage}
                onClick={() => void floorsQuery.fetchNextPage()}
              >
                {floorsQuery.isFetchingNextPage ? "Loading…" : "View more"}
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
