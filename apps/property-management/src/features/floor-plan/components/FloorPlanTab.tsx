import { FloorPlanEditor } from "./FloorPlanEditor";
import { parseFloorLayoutJson } from "../layout-json";
import type { LayoutJSON } from "../floor-plan.types";
import {
  unitPayloadToCreateRequest,
  unitPayloadToUpdateRequest,
} from "../unit-api-map";
import type { UnitPayload } from "../floor-plan.types";
import type { PrtyFloorDto } from "@property-management/shared/types/prty-api.types";
import {
  useCreatePrtyUnit,
  useDeletePrtyUnit,
  useUpdatePrtyUnit,
} from "@property-management/shared/queries/prty-unit.query";
import { useUpdatePrtyFloor } from "@property-management/shared/queries/prty-floor.query";

export interface FloorPlanTabProps {
  floor: PrtyFloorDto;
  buildingId: number;
}

export function FloorPlanTab({ floor, buildingId }: FloorPlanTabProps) {
  const updateFloor = useUpdatePrtyFloor();
  const createUnit = useCreatePrtyUnit();
  const updateUnit = useUpdatePrtyUnit();
  const deleteUnit = useDeletePrtyUnit();

  const widthM = floor.width ?? 40;
  const lengthM = floor.length ?? 30;

  const initialLayout = parseFloorLayoutJson(floor.layout);

  async function onSaveLayout(layout: LayoutJSON) {
    if (floor.id == null) return;
    await updateFloor.mutateAsync({
      id: floor.id,
      body: {
        buildingId: floor.buildingId ?? buildingId,
        floorNumber: floor.floorNumber ?? 0,
        displayName: floor.displayName ?? "",
        status: floor.status ?? "ACTIVE",
        layout: JSON.stringify(layout),
        width: layout.canvas.width_m,
        length: layout.canvas.height_m,
        totalAreaSqm: floor.totalAreaSqm,
      },
    });
  }

  async function onSaveUnit(payload: UnitPayload) {
    if (floor.id == null) throw new Error("Missing floor id");
    const existingId = payload.existing_unit_id;
    if (existingId != null) {
      await updateUnit.mutateAsync({
        id: existingId,
        body: unitPayloadToUpdateRequest(floor.id, payload),
      });
      return { unitId: existingId };
    }
    const body = unitPayloadToCreateRequest(floor.id, payload);
    const created = await createUnit.mutateAsync(body);
    const id = created.id;
    if (id == null) return undefined;
    return { unitId: id };
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-stone-600">
        Draw blocks and use Save layout to persist the canvas, or select a
        group, fill in unit details, and Save unit to create or update the unit
        and the layout together. Deleting a block updates the layout; if it was
        the last block for a saved unit, that unit is removed on the server too.
      </p>
      <FloorPlanEditor
        canvasWidth={widthM}
        canvasHeight={lengthM}
        initialLayout={initialLayout}
        gridSize={1}
        onSaveLayout={onSaveLayout}
        onSaveUnit={onSaveUnit}
        onDeleteUnit={(id) => deleteUnit.mutateAsync(id)}
      />
    </div>
  );
}
