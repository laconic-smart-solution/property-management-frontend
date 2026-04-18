import globalSearchRoutes from "@/data/global-search-routes.json";

export type GlobalSearchRouteEntry = {
  id: string;
  path: string;
  title: string;
  subtitle: string;
  keywords: string[];
  moduleId: string;
};

export const GLOBAL_SEARCH_ROUTES: GlobalSearchRouteEntry[] =
  globalSearchRoutes as GlobalSearchRouteEntry[];

function normalize(text: string): string {
  return text.trim().toLowerCase();
}

function entryMatchesQuery(entry: GlobalSearchRouteEntry, q: string): boolean {
  const n = normalize(q);
  if (!n) return true;

  const haystacks = [
    entry.title,
    entry.subtitle,
    entry.path.replace(/\//g, " "),
    ...entry.keywords,
  ].map(normalize);

  const tokens = n.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;

  return tokens.every((token) => haystacks.some((h) => h.includes(token)));
}

export function filterGlobalSearchRoutes(
  entries: readonly GlobalSearchRouteEntry[],
  allowedModules: ReadonlySet<string>,
  query: string,
): GlobalSearchRouteEntry[] {
  const allowed = entries.filter(
    (e) => e.moduleId === "core" || allowedModules.has(e.moduleId),
  );

  return allowed.filter((e) => entryMatchesQuery(e, query));
}
