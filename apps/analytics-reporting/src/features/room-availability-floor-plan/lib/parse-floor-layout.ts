import type { LayoutJSON } from "@property-management/features/floor-plan/floor-plan.types";

export function parseFloorLayout(layoutRaw: string | undefined): LayoutJSON | null {
  if (!layoutRaw?.trim()) return null;
  try {
    const parsed = JSON.parse(layoutRaw) as LayoutJSON;
    if (!parsed?.blocks || !Array.isArray(parsed.blocks)) return null;
    if (!parsed.canvas) return null;
    return parsed;
  } catch {
    return null;
  }
}
