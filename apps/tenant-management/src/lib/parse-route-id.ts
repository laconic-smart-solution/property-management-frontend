export function parseRouteId(param: string | undefined): number | undefined {
  if (param === undefined || param === "") return undefined;
  const n = Number(param);
  return Number.isFinite(n) ? n : undefined;
}
