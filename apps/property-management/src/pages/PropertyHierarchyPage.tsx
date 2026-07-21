import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, EmptyState, ErrorState, Skeleton } from "@repo/ui";
import { usePagination } from "@repo/hooks";
import { Building2 } from "lucide-react";
import { PageHeader } from "@property-management/components/PageHeader";
import { PaginationBar } from "@property-management/components/PaginationBar";
import { getApiErrorMessage } from "@property-management/lib/get-api-error-message";
import { cn } from "@property-management/lib/cn";
import { usePrtyProjectsAllPage } from "@property-management/shared/queries/prty-project.query";
import type {
  BuildingSummaryDto,
  FloorSummaryDto,
  PrtyProjectSummaryDto,
  UnitSummaryDto,
} from "@property-management/shared/types/prty-api.types";

function safeName(value: string | undefined, fallback: string): string {
  const v = value?.trim();
  return v && v.length > 0 ? v : fallback;
}

type HierarchyRow = {
  project: PrtyProjectSummaryDto;
  building?: BuildingSummaryDto;
  floor?: FloorSummaryDto;
  unit?: UnitSummaryDto;
  projectKey: string;
  buildingKey: string;
  floorKey: string;
};

function hierarchyRowDetailPath(row: HierarchyRow): string | null {
  const p = row.project.id;
  if (p == null) return null;
  const b = row.building?.id;
  const f = row.floor?.id;
  const u = row.unit?.id;
  if (b != null && f != null && u != null) {
    return `/properties/${String(p)}/buildings/${String(b)}/floors/${String(f)}/units/${String(u)}`;
  }
  if (b != null && f != null) {
    return `/properties/${String(p)}/buildings/${String(b)}/floors/${String(f)}`;
  }
  if (b != null) {
    return `/properties/${String(p)}/buildings/${String(b)}`;
  }
  return `/properties/${String(p)}`;
}

export function PropertyHierarchyPage() {
  const navigate = useNavigate();
  const { page, pageSize, setPage, setPageSize } = usePagination({
    defaultPage: 1,
    defaultPageSize: 10,
    maxPageSize: 200,
  });

  const hierarchyQuery = usePrtyProjectsAllPage({
    pageNumber: page,
    pageSize,
  });

  const projects = hierarchyQuery.data?.data ?? [];
  const rows = useMemo(() => {
    const out: HierarchyRow[] = [];
    projects.forEach((project, pIndex) => {
      const projectKey = `p:${project.id ?? pIndex}`;
      const buildings = project.buildings?.length ? project.buildings : [undefined];
      buildings.forEach((building, bIndex) => {
        const buildingKey = `${projectKey}|b:${building?.id ?? bIndex}`;
        const floors = building?.floors?.length ? building.floors : [undefined];
        floors.forEach((floor, fIndex) => {
          const floorKey = `${buildingKey}|f:${floor?.id ?? fIndex}`;
          const units = floor?.units?.length ? floor.units : [undefined];
          units.forEach((unit) => {
            out.push({
              project,
              building,
              floor,
              unit,
              projectKey,
              buildingKey,
              floorKey,
            });
          });
        });
      });
    });
    return out;
  }, [projects]);

  const spanMaps = useMemo(() => {
    const projectSpans = new Map<string, number>();
    const buildingSpans = new Map<string, number>();
    const floorSpans = new Map<string, number>();
    rows.forEach((row) => {
      projectSpans.set(row.projectKey, (projectSpans.get(row.projectKey) ?? 0) + 1);
      buildingSpans.set(row.buildingKey, (buildingSpans.get(row.buildingKey) ?? 0) + 1);
      floorSpans.set(row.floorKey, (floorSpans.get(row.floorKey) ?? 0) + 1);
    });
    return { projectSpans, buildingSpans, floorSpans };
  }, [rows]);

  if (hierarchyQuery.isPending) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-72 w-full rounded-lg" />
      </div>
    );
  }

  if (hierarchyQuery.isError) {
    return (
      <ErrorState
        title="Could not load hierarchy"
        description={getApiErrorMessage(hierarchyQuery.error)}
        onRetry={() => void hierarchyQuery.refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Properties", to: "/home?module=property-management" },
          { label: "Overall navigator" },
        ]}
        title="Overall Property Navigator"
        actions={
          <Button asChild variant="outline">
            <Link to="/properties">Back to project list</Link>
          </Button>
        }
      />

      {projects.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No data found"
          description="No project/building/floor/unit hierarchy available."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
          <div className="max-h-[62vh] overflow-auto">
            <table className="w-full min-w-[960px] table-fixed border-collapse text-left text-sm">
              <thead className="sticky top-0 z-10 bg-stone-50/95 backdrop-blur supports-[backdrop-filter]:bg-stone-50/80">
                <tr className="border-b border-stone-200">
                  <th className="w-1/4 border-r border-stone-200 px-4 py-3 text-left text-sm font-semibold text-stone-700">
                  Projects
                  </th>
                  <th className="w-1/4 border-r border-stone-200 px-4 py-3 text-left text-sm font-semibold text-stone-700">
                  Buildings
                  </th>
                  <th className="w-1/4 border-r border-stone-200 px-4 py-3 text-left text-sm font-semibold text-stone-700">
                  Floors
                  </th>
                  <th className="w-1/4 px-4 py-3 text-left text-sm font-semibold text-stone-700">
                  Units
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => {
                  const prev = index > 0 ? rows[index - 1] : undefined;
                  const showProject = !prev || prev.projectKey !== row.projectKey;
                  const showBuilding = !prev || prev.buildingKey !== row.buildingKey;
                  const showFloor = !prev || prev.floorKey !== row.floorKey;

                  const rowNavTo = hierarchyRowDetailPath(row);

                  return (
                    <tr
                      key={`${row.projectKey}|${row.buildingKey}|${row.floorKey}|u:${row.unit?.id ?? index}`}
                      aria-label={rowNavTo ? "Open property detail for this row" : undefined}
                      className={cn(
                        "border-b border-stone-100 align-top transition-colors hover:bg-stone-100 last:border-b-0",
                        rowNavTo && "cursor-pointer",
                      )}
                      onClick={(e) => {
                        if (!rowNavTo) return;
                        if (!(e.target instanceof HTMLElement)) return;
                        if (
                          e.target.closest(
                            "a, button, input, select, textarea, [role='button'], [role='menuitem']",
                          )
                        ) {
                          return;
                        }
                        navigate(rowNavTo);
                      }}
                    >
                      {showProject ? (
                        <td
                          rowSpan={spanMaps.projectSpans.get(row.projectKey) ?? 1}
                          className="border-r border-stone-200 px-4 py-3"
                        >
                          <div className="text-sm font-medium text-stone-900">
                            {safeName(row.project.name, `Project #${String(row.project.id ?? index + 1)}`)}
                          </div>
                          {row.project.id != null ? (
                            <Link
                              className="mt-1 inline-block text-xs font-medium text-primary hover:underline"
                              to={`/properties/${String(row.project.id)}`}
                            >
                              Open project detail
                            </Link>
                          ) : null}
                        </td>
                      ) : null}

                      {showBuilding ? (
                        <td
                          rowSpan={spanMaps.buildingSpans.get(row.buildingKey) ?? 1}
                          className="border-r border-stone-200 px-4 py-3"
                        >
                          <div className="text-sm font-medium text-stone-900">
                            {row.building
                              ? safeName(row.building.name, `Building #${String(row.building.id ?? index + 1)}`)
                              : "—"}
                          </div>
                          {row.project.id != null && row.building?.id != null ? (
                            <Link
                              className="mt-1 inline-block text-xs font-medium text-primary hover:underline"
                              to={`/properties/${String(row.project.id)}/buildings/${String(row.building.id)}`}
                            >
                              Open building detail
                            </Link>
                          ) : null}
                        </td>
                      ) : null}

                      {showFloor ? (
                        <td
                          rowSpan={spanMaps.floorSpans.get(row.floorKey) ?? 1}
                          className="border-r border-stone-200 px-4 py-3"
                        >
                          <div className="text-sm font-medium text-stone-900">
                            {row.floor
                              ? safeName(row.floor.name, `Floor #${String(row.floor.id ?? index + 1)}`)
                              : "—"}
                          </div>
                          {row.project.id != null &&
                          row.building?.id != null &&
                          row.floor?.id != null ? (
                            <Link
                              className="mt-1 inline-block text-xs font-medium text-primary hover:underline"
                              to={`/properties/${String(row.project.id)}/buildings/${String(row.building.id)}/floors/${String(row.floor.id)}`}
                            >
                              Open floor detail
                            </Link>
                          ) : null}
                        </td>
                      ) : null}

                      <td className="px-4 py-3">
                        <div className="text-sm font-medium text-stone-900">
                          {row.unit
                            ? safeName(row.unit.name, `Unit #${String(row.unit.id ?? index + 1)}`)
                            : "—"}
                        </div>
                        {row.project.id != null &&
                        row.building?.id != null &&
                        row.floor?.id != null &&
                        row.unit?.id != null ? (
                          <Link
                            className="mt-1 inline-block text-xs font-medium text-primary hover:underline"
                            to={`/properties/${String(row.project.id)}/buildings/${String(row.building.id)}/floors/${String(row.floor.id)}/units/${String(row.unit.id)}`}
                          >
                            Open unit detail
                          </Link>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <PaginationBar
            pageNumber={page}
            pageSize={pageSize}
            totalPages={hierarchyQuery.data?.totalPages ?? 1}
            totalCount={hierarchyQuery.data?.totalCount ?? 0}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            pageSizeOptions={[5, 10, 20, 50]}
            isLoading={hierarchyQuery.isFetching}
          />
        </div>
      )}
    </div>
  );
}
