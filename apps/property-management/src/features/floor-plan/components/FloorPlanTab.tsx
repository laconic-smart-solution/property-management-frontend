import { Button } from "@repo/ui";
import { Sparkles } from "lucide-react";
import { useMemo } from "react";
import { FloorPlanEditor } from "./FloorPlanEditor";
import { floorNeedsStarterLayout } from "../apply-starter-floor-layout";
import { useGenerateStarterFloorLayout } from "../hooks/use-generate-starter-floor-layout";
import { parseFloorLayoutJson } from "../layout-json";
import type { LayoutJSON } from "../floor-plan.types";
import {
  unitPayloadToCreateRequest,
  unitPayloadToUpdateRequest,
} from "../unit-api-map";
import type { UnitPayload } from "../floor-plan.types";
import type {
  PrtyFloorDto,
  PrtyUnitDto,
  PrtyUnitTypeDto,
} from "@property-management/shared/types/prty-api.types";
import {
  useCreatePrtyUnit,
  useDeletePrtyUnit,
  useUpdatePrtyUnit,
} from "@property-management/shared/queries/prty-unit.query";
import { useUpdatePrtyFloor } from "@property-management/shared/queries/prty-floor.query";
import { usePrtyUnitTypes } from "@property-management/shared/queries/prty-unit-type.query";

export interface FloorPlanTabProps {
  floor: PrtyFloorDto;
  buildingId: number;
  units?: PrtyUnitDto[];
}

function toTimeInputValue(v: string | undefined): string {
  if (!v) return "";
  return v.length >= 5 ? v.slice(0, 5) : v;
}

export function FloorPlanTab({ floor, buildingId, units = [] }: FloorPlanTabProps) {
  const updateFloor = useUpdatePrtyFloor();
  const createUnit = useCreatePrtyUnit();
  const updateUnit = useUpdatePrtyUnit();
  const deleteUnit = useDeletePrtyUnit();
  const unitTypesQ = usePrtyUnitTypes();
  const generateLayout = useGenerateStarterFloorLayout();

  const needsStarterLayout = useMemo(
    () => floorNeedsStarterLayout(floor) && units.length > 0,
    [floor, units.length],
  );

  const widthM = floor.width ?? 40;
  const lengthM = floor.length ?? 30;

  const initialLayout = useMemo(() => {
    const parsed = parseFloorLayoutJson(floor.layout);
    if (!parsed || !parsed.blocks.length || !units.length) return parsed;

    const byUnitId = new Map<number, PrtyUnitDto>();
    const byBlockId = new Map<string, PrtyUnitDto>();
    for (const u of units) {
      if (u.id != null) byUnitId.set(u.id, u);
      if (!u.layout) continue;
      try {
        const obj = JSON.parse(u.layout) as { blocks?: Array<{ block_id?: string }> };
        for (const b of obj.blocks ?? []) {
          if (typeof b.block_id === "string" && b.block_id.trim()) {
            byBlockId.set(b.block_id, u);
          }
        }
      } catch {
        // Ignore malformed legacy unit layout JSON.
      }
    }

    return {
      ...parsed,
      blocks: parsed.blocks.map((b) => {
        const idFromBlock =
          b.unit_id && !String(b.unit_id).startsWith("local-")
            ? Number(b.unit_id)
            : NaN;
        const unit =
          (Number.isFinite(idFromBlock) ? byUnitId.get(idFromBlock) : undefined) ??
          byBlockId.get(b.block_id);
        if (!unit) return b;

        const base = b.unit_data ?? null;
        const fromTime = toTimeInputValue(unit.availableFromTime);
        const toTime = toTimeInputValue(unit.availableToTime);

        return {
          ...b,
          unit_id: b.unit_id ?? (unit.id != null ? String(unit.id) : null),
          unit_data: {
            code: unit.code ?? base?.code ?? "",
            name: unit.name ?? base?.name ?? "",
            unitTypeId: unit.unitTypeId ?? base?.unitTypeId ?? null,
            unitTypeName: base?.unitTypeName,
            unitTypeColor: base?.unitTypeColor,
            type: base?.type,
            capacity: unit.capacity ?? base?.capacity ?? 1,
            price_per_minute: unit.pricePerMinute ?? base?.price_per_minute ?? 0,
            promo_price_per_minute:
              unit.promoPrice != null && unit.promoPrice > 0
                ? unit.promoPrice
                : (base?.promo_price_per_minute ?? 0),
            minimum_reservation_time_hours:
              unit.minimumReservationTimeHours ??
              base?.minimum_reservation_time_hours,
            available_from_time: fromTime || base?.available_from_time || "",
            available_to_time: toTime || base?.available_to_time || "",
            bookable: unit.bookable ?? base?.bookable ?? true,
            rentable: unit.rentable ?? base?.rentable ?? false,
            virtual_office: unit.virtualOffice ?? base?.virtual_office ?? false,
            virtual_office_max_slots:
              unit.virtualOfficeMaxSlots != null && unit.virtualOfficeMaxSlots > 0
                ? unit.virtualOfficeMaxSlots
                : base?.virtual_office_max_slots,
            price_per_month:
              unit.pricePerMonth != null && unit.pricePerMonth > 0
                ? unit.pricePerMonth
                : base?.price_per_month,
            price_per_year:
              unit.pricePerYear != null && unit.pricePerYear > 0
                ? unit.pricePerYear
                : base?.price_per_year,
            deposit_price_per_day:
              unit.depositPricePerDay != null && unit.depositPricePerDay > 0
                ? unit.depositPricePerDay
                : base?.deposit_price_per_day,
            is_facility: unit.facility ?? base?.is_facility ?? false,
            need_approval: unit.needApproval ?? base?.need_approval ?? true,
            status: (unit.status ?? base?.status ?? "AVAILABLE") as
              | "AVAILABLE"
              | "ON_HOLD"
              | "OCCUPIED"
              | "MAINTENANCE"
              | "DISABLED",
          },
        };
      }),
    };
  }, [floor.layout, units]);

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

  async function onGenerateStarterLayout() {
    await generateLayout.mutateAsync({
      floor,
      units,
      unitTypes: (unitTypesQ.data ?? []) as PrtyUnitTypeDto[],
      options: { seed: `floor-${floor.id ?? 0}-${Date.now()}` },
    });
  }

  return (
    <div className="space-y-4">
      {needsStarterLayout ? (
        <div className="flex flex-col gap-3 rounded-lg border border-dashed border-amber-300 bg-amber-50/80 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-amber-950">
              No floor plan yet
            </p>
            <p className="mt-1 text-sm text-amber-900/80">
              This floor has {units.length} unit(s) but no canvas layout. Generate a
              starter grid to place them automatically, then refine in the editor.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            className="shrink-0 border-amber-400 bg-white hover:bg-amber-50"
            disabled={generateLayout.isPending || unitTypesQ.isPending}
            onClick={() => void onGenerateStarterLayout()}
          >
            <Sparkles className="size-4" />
            {generateLayout.isPending ? "Generating…" : "Generate starter layout"}
          </Button>
        </div>
      ) : null}
      <p className="text-sm text-stone-600">
        Draw blocks and use Save layout to persist the canvas, or select a
        group, fill in unit details, and Save unit to create or update the unit
        and the layout together. Deleting a block updates the layout; if it was
        the last block for a saved unit, that unit is removed on the server too.
      </p>
      {!needsStarterLayout ? (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={generateLayout.isPending || units.length === 0}
            onClick={() => void onGenerateStarterLayout()}
          >
            <Sparkles className="size-4" />
            {generateLayout.isPending ? "Regenerating…" : "Regenerate layout"}
          </Button>
        </div>
      ) : null}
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
