/** Minimal unit fields for customer-facing contract list labels. */
export type PropertyUnitListHint = {
  name?: string | null;
  code?: string | null;
  floorDisplayName?: string | null;
};

export function formatPropertyUnitListTitle(
  unit: PropertyUnitListHint | null | undefined,
): string | null {
  const name = unit?.name?.trim();
  const code = unit?.code?.trim();
  if (name && code && name.toLowerCase() !== code.toLowerCase()) {
    return `${name} · ${code}`;
  }
  return name || code || null;
}

export function formatPropertyUnitLocationLine(
  unit: PropertyUnitListHint | null | undefined,
): string | null {
  return unit?.floorDisplayName?.trim() || null;
}

export function resolveServiceOfferNames(
  offerIds: number[],
  nameById: Readonly<Record<number, string | undefined>>,
): string[] {
  return offerIds
    .map((id) => nameById[id]?.trim())
    .filter((name): name is string => Boolean(name));
}

/** Primary title from one or more catalog service names. */
export function formatServiceListTitle(names: string[]): string | null {
  if (names.length === 0) return null;
  if (names.length === 1) return names[0]!;
  if (names.length === 2) return `${names[0]} · ${names[1]}`;
  return `${names[0]} · ${names[1]} +${names.length - 2} more`;
}
