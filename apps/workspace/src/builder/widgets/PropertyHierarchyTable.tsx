import { useMemo } from "react";
import type { PropertyHierarchyData, PropertyHierarchyRow } from "../mock/mockData";
import { WidgetLabel } from "./WidgetLabel";

// Mirrors the real "Overall Property Navigator" page
// (apps/property-management/src/pages/PropertyHierarchyPage.tsx): a flat
// list of Project/Building/Floor/Unit rows rendered as a spreadsheet-style
// table with rowSpan-merged cells, instead of a generic indented tree —
// same 4-level hierarchy and table shape, just scaled down for a card.
function rowKey(row: PropertyHierarchyRow, index: number): string {
  return `${row.project}|${row.building}|${row.floor}|${row.unit}|${index}`;
}

export default function PropertyHierarchyTable({ label, data }: { label: string; data: PropertyHierarchyData }) {
  const rows = data.rows ?? [];

  const spans = useMemo(() => {
    const projectSpans = new Map<string, number>();
    const buildingSpans = new Map<string, number>();
    const floorSpans = new Map<string, number>();
    rows.forEach((row) => {
      const projectKey = row.project;
      const buildingKey = `${row.project}|${row.building}`;
      const floorKey = `${row.project}|${row.building}|${row.floor}`;
      projectSpans.set(projectKey, (projectSpans.get(projectKey) ?? 0) + 1);
      buildingSpans.set(buildingKey, (buildingSpans.get(buildingKey) ?? 0) + 1);
      floorSpans.set(floorKey, (floorSpans.get(floorKey) ?? 0) + 1);
    });
    return { projectSpans, buildingSpans, floorSpans };
  }, [rows]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <WidgetLabel>{label}</WidgetLabel>
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full table-fixed border-collapse text-[11px]">
          <thead>
            <tr>
              {["Project", "Building", "Floor", "Unit"].map((col) => (
                <th
                  key={col}
                  className="border-b border-border px-1.5 py-1 text-left whitespace-nowrap text-muted-foreground"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const prev = index > 0 ? rows[index - 1] : undefined;
              const projectKey = row.project;
              const buildingKey = `${row.project}|${row.building}`;
              const floorKey = `${row.project}|${row.building}|${row.floor}`;
              const prevBuildingKey = prev ? `${prev.project}|${prev.building}` : undefined;
              const prevFloorKey = prev ? `${prev.project}|${prev.building}|${prev.floor}` : undefined;

              const showProject = !prev || prev.project !== row.project;
              const showBuilding = !prev || prevBuildingKey !== buildingKey;
              const showFloor = !prev || prevFloorKey !== floorKey;

              return (
                <tr key={rowKey(row, index)}>
                  {showProject ? (
                    <td
                      rowSpan={spans.projectSpans.get(projectKey) ?? 1}
                      className="border-b border-border/60 px-1.5 py-1 align-top font-medium text-foreground"
                    >
                      {row.project}
                    </td>
                  ) : null}
                  {showBuilding ? (
                    <td
                      rowSpan={spans.buildingSpans.get(buildingKey) ?? 1}
                      className="border-b border-border/60 px-1.5 py-1 align-top"
                    >
                      {row.building}
                    </td>
                  ) : null}
                  {showFloor ? (
                    <td
                      rowSpan={spans.floorSpans.get(floorKey) ?? 1}
                      className="border-b border-border/60 px-1.5 py-1 align-top"
                    >
                      {row.floor}
                    </td>
                  ) : null}
                  <td className="border-b border-border/60 px-1.5 py-1 align-top text-muted-foreground">
                    {row.unit}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
