import type { LayoutJSON, UnitPayload } from "./floor-plan.types";

export function parseFloorLayoutJson(
  raw: string | null | undefined,
): LayoutJSON | undefined {
  if (raw == null || String(raw).trim() === "") return undefined;
  try {
    const o = JSON.parse(raw) as unknown;
    if (
      o &&
      typeof o === "object" &&
      "canvas" in o &&
      "blocks" in o &&
      Array.isArray((o as LayoutJSON).blocks)
    ) {
      return o as LayoutJSON;
    }
  } catch {
    /* invalid JSON */
  }
  return undefined;
}

export function stringifyFloorLayout(layout: LayoutJSON): string {
  return JSON.stringify(layout);
}

/** JSON stored in `PrtyUnitDto.layout` — unit geometry on the floor canvas. */
export function unitPayloadToLayoutJson(payload: UnitPayload): string {
  return JSON.stringify({
    blocks: payload.blocks,
  });
}
