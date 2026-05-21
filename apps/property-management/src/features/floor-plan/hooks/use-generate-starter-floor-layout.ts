import { useMutation, useQueryClient } from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import {
  applyStarterFloorLayout,
  applyStarterFloorLayoutsForBuilding,
} from "@property-management/features/floor-plan/apply-starter-floor-layout";
import type { GenerateAiFloorLayoutOptions } from "@property-management/features/floor-plan/generate-ai-floor-layout";
import { prtyKeys } from "@property-management/shared/queries/prty.query-keys";
import { prtyFloorService } from "@property-management/shared/services/prty-floor.service";
import { prtyUnitService } from "@property-management/shared/services/prty-unit.service";
import type {
  PrtyFloorDto,
  PrtyUnitDto,
  PrtyUnitTypeDto,
} from "@property-management/shared/types/prty-api.types";

type GenerateStarterFloorLayoutArgs = {
  floor: PrtyFloorDto;
  units: PrtyUnitDto[];
  unitTypes: PrtyUnitTypeDto[];
  options?: GenerateAiFloorLayoutOptions;
};

type GenerateBuildingStarterLayoutsArgs = {
  floors: PrtyFloorDto[];
  units: PrtyUnitDto[];
  unitTypes: PrtyUnitTypeDto[];
  options?: GenerateAiFloorLayoutOptions;
};

export function useGenerateStarterFloorLayout() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      floor,
      units,
      unitTypes,
      options,
    }: GenerateStarterFloorLayoutArgs) => {
      return applyStarterFloorLayout({
        floor,
        units,
        unitTypes,
        options: {
          shuffle: true,
          ...options,
          seed: options?.seed ?? `floor-${floor.id ?? 0}-${Date.now()}`,
        },
        updateFloor: (id, body) => prtyFloorService.update(id, body),
        updateUnit: (id, body) => prtyUnitService.update(id, body),
      });
    },
    onSuccess: (_count, args) => {
      void qc.invalidateQueries({ queryKey: prtyKeys.floors.all() });
      void qc.invalidateQueries({ queryKey: prtyKeys.units.all() });
      if (args.floor.id != null) {
        void qc.invalidateQueries({ queryKey: prtyKeys.floors.detail(args.floor.id) });
      }
      showToast.success({
        title: "Starter floor plan generated",
        description: "Units are placed on the canvas. Open the floor plan tab to review.",
      });
    },
    onError: (error: unknown) => {
      showToast.error({
        title: "Could not generate floor plan",
        description: error instanceof Error ? error.message : "Unknown error",
      });
    },
  });
}

export function useGenerateBuildingStarterFloorLayouts() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      floors,
      units,
      unitTypes,
      options,
    }: GenerateBuildingStarterLayoutsArgs) => {
      return applyStarterFloorLayoutsForBuilding({
        floors,
        units,
        unitTypes,
        options: {
          shuffle: true,
          ...options,
          seed: options?.seed ?? `building-${floors[0]?.buildingId ?? 0}-${Date.now()}`,
        },
        updateFloor: (id, body) => prtyFloorService.update(id, body),
        updateUnit: (id, body) => prtyUnitService.update(id, body),
      });
    },
    onSuccess: (result) => {
      void qc.invalidateQueries({ queryKey: prtyKeys.floors.all() });
      void qc.invalidateQueries({ queryKey: prtyKeys.units.all() });
      showToast.success({
        title: "Starter floor plans generated",
        description: `${result.floorsUpdated} floor(s), ${result.unitsUpdated} unit layout(s) updated.`,
      });
    },
    onError: (error: unknown) => {
      showToast.error({
        title: "Could not generate floor plans",
        description: error instanceof Error ? error.message : "Unknown error",
      });
    },
  });
}
