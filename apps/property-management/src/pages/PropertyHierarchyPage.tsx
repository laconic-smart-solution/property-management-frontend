import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Button, EmptyState, ErrorState, Skeleton } from "@repo/ui";
import { Building2 } from "lucide-react";
import { PageHeader } from "@property-management/components/PageHeader";
import { getApiErrorMessage } from "@property-management/lib/get-api-error-message";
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

export function PropertyHierarchyPage() {
  const hierarchyQuery = usePrtyProjectsAllPage({
    pageNumber: 1,
    pageSize: 500,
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
          { label: "Properties", to: "/properties" },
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
        <div className="overflow-hidden rounded-lg border-2 border-stone-900 bg-white shadow-sm">
          <table className="w-full table-fixed border-collapse">
            <thead>
              <tr className="border-b border-stone-900">
                <th className="w-1/4 border-r border-stone-900 px-3 py-2 text-left text-sm font-semibold">
                  Projects
                </th>
                <th className="w-1/4 border-r border-stone-900 px-3 py-2 text-left text-sm font-semibold">
                  Buildings
                </th>
                <th className="w-1/4 border-r border-stone-900 px-3 py-2 text-left text-sm font-semibold">
                  Floors
                </th>
                <th className="w-1/4 px-3 py-2 text-left text-sm font-semibold">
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

                return (
                  <tr key={`${row.projectKey}|${row.buildingKey}|${row.floorKey}|u:${row.unit?.id ?? index}`} className="border-b border-stone-200 align-top last:border-b-0">
                    {showProject ? (
                      <td
                        rowSpan={spanMaps.projectSpans.get(row.projectKey) ?? 1}
                        className="border-r border-stone-900 px-3 py-2"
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
                        className="border-r border-stone-900 px-3 py-2"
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
                        className="border-r border-stone-900 px-3 py-2"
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

                    <td className="px-3 py-2">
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
      )}
    </div>
  );
}
