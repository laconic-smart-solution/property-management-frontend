import type { LayoutJSON } from "./floor-plan.types";

/** Sample layout for UI preview only (no API). */
export function createDummyInitialLayout(
  canvasWidthM: number,
  canvasHeightM: number,
): LayoutJSON {
  const idA = "dummy-block-a";
  const idB = "dummy-block-b";
  return {
    canvas: {
      width_m: canvasWidthM,
      height_m: canvasHeightM,
      grid_size: 1,
    },
    blocks: [
      {
        block_id: idA,
        unit_id: null,
        pos_x: Math.min(4, canvasWidthM * 0.08),
        pos_y: Math.min(4, canvasHeightM * 0.1),
        width_m: 6,
        length_m: 5,
        rotation: 0,
        color: "#D6D3D1",
        unit_data: {
          code: "A-101",
          name: "Sample desk pod",
          type: "HOT_DESK",
          category: "WORK",
          capacity: 8,
          is_reservable: true,
          is_bookable: true,
          need_approval: false,
          status: "AVAILABLE",
        },
        group_id: idA,
        parent_block_id: null,
        attach_edge: null,
        attach_offset: null,
      },
      {
        block_id: idB,
        unit_id: null,
        pos_x: Math.min(16, canvasWidthM * 0.35),
        pos_y: Math.min(6, canvasHeightM * 0.15),
        width_m: 5,
        length_m: 4,
        rotation: 0,
        color: "#D6D3D1",
        unit_data: null,
        group_id: idB,
        parent_block_id: null,
        attach_edge: null,
        attach_offset: null,
      },
    ],
  };
}
