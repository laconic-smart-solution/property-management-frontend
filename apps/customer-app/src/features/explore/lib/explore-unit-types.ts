import type { PrtyUnitTypeDto } from "@property-management/shared/types/prty-api.types";

/** Collapse Hot Desk / Hotdesk / spacing variants to one chip key. */
export function normalizeUnitTypeKey(label: string): string {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

/** Display label for type chips — fix known typos we control. */
export function displayUnitTypeLabel(raw: string | undefined, id: number): string {
  const t = (raw ?? "").trim() || `Type ${id}`;
  const key = normalizeUnitTypeKey(t);
  if (key === "hotdesk") return "Hot Desk";
  // Fix API typos like "Stardard" / "Stardard Desk"
  return t.replace(/\bStardard\b/gi, "Standard");
}

/** Dedupe catalog unit types by normalized label (e.g. Hot Desk once). */
export function dedupeUnitTypesByLabel(types: PrtyUnitTypeDto[]): PrtyUnitTypeDto[] {
  const seen = new Set<string>();
  const out: PrtyUnitTypeDto[] = [];
  for (const ut of types) {
    if (ut.id == null) continue;
    const label = displayUnitTypeLabel(ut.type, ut.id);
    const key = normalizeUnitTypeKey(label);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ ...ut, type: label });
  }
  return out;
}

/** Catalog unit types sorted by label, deduped — shared by explore filters and landing search. */
export function sortedCustomerUnitTypes(types: PrtyUnitTypeDto[] | undefined): PrtyUnitTypeDto[] {
  return dedupeUnitTypesByLabel(
    [...(types ?? [])].sort((a, b) =>
      (a.type ?? "").localeCompare(b.type ?? "", undefined, { sensitivity: "base" }),
    ),
  );
}
