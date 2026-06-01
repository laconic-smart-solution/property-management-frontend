import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { ServiceContractPropertyEntityType } from "@repo/contract";
import {
  getPrtyBuildingById,
  getPrtyFloorById,
  getPrtyProjectById,
  getPrtyUnitById,
  postPrtyBuildingsPageable,
  postPrtyFloorsPageable,
  postPrtyProjectsPageable,
  postPrtyUnitsPageable,
  type PrtyBuildingListRow,
  type PrtyFloorListRow,
  type PrtyProjectListRow,
  type PrtyUnitListRow,
} from "@contract-agreement/shared/api/lily-prty-api";

export type PrtyContractEntityListRow =
  | PrtyProjectListRow
  | PrtyBuildingListRow
  | PrtyFloorListRow
  | PrtyUnitListRow;

export const lilyPrtyEntityQueryKeys = {
  root: ["lily", "prty", "contract-entity"] as const,
  byId: (kind: ServiceContractPropertyEntityType, id: number) =>
    [...lilyPrtyEntityQueryKeys.root, "by-id", kind, id] as const,
  infinite: (kind: ServiceContractPropertyEntityType, search: string) =>
    [
      ...lilyPrtyEntityQueryKeys.root,
      kind,
      kind === "UNIT" ? "rentable-available" : "all",
      search,
    ] as const,
};

const PAGE_SIZE = 20;

type ContractEntityFilter = Record<string, string | boolean | undefined>;

function filterForKind(kind: ServiceContractPropertyEntityType, q: string): ContractEntityFilter {
  const t = q.trim();
  switch (kind) {
    case "PROJECT":
      return t ? { name: t } : {};
    case "BUILDING":
      return t ? { name: t } : {};
    case "FLOOR":
      return t ? { displayName: t } : {};
    case "UNIT": {
      // Lease-style units that are open for a new contract (not on hold / maintenance / occupied).
      const base = { rentable: true, status: "AVAILABLE" };
      return t ? { ...base, keyword: t } : base;
    }
    default:
      return {};
  }
}

/** Resolves a saved contract `entityId` to a display row (works even when the unit is not in rentable search). */
export function usePrtyContractEntityById(
  kind: ServiceContractPropertyEntityType,
  id: number | null | undefined,
) {
  const entityId = id != null && id > 0 ? id : null;
  return useQuery({
    queryKey:
      entityId != null ? lilyPrtyEntityQueryKeys.byId(kind, entityId) : lilyPrtyEntityQueryKeys.root,
    queryFn: async (): Promise<PrtyContractEntityListRow> => {
      switch (kind) {
        case "PROJECT": {
          const d = await getPrtyProjectById(entityId!);
          return { id: d.id, name: d.name, cityName: d.cityName };
        }
        case "BUILDING": {
          const d = await getPrtyBuildingById(entityId!);
          return {
            id: d.id,
            name: d.name,
            code: d.code,
            projectId: d.projectId,
            projectName: d.projectName,
          };
        }
        case "FLOOR": {
          const d = await getPrtyFloorById(entityId!);
          return {
            id: d.id,
            displayName: d.displayName,
            buildingId: d.buildingId,
            buildingCode: d.buildingCode,
            floorNumber: d.floorNumber,
          };
        }
        case "UNIT": {
          const d = await getPrtyUnitById(entityId!);
          return {
            id: d.id,
            name: d.name,
            code: d.code,
            floorId: d.floorId,
            floorDisplayName: d.floorDisplayName,
          };
        }
        default:
          throw new Error(`Unsupported entity kind: ${kind}`);
      }
    },
    enabled: entityId != null,
    staleTime: 60_000,
  });
}

export function usePrtyContractEntityInfiniteSearch(
  kind: ServiceContractPropertyEntityType,
  debouncedSearch: string,
  options: { enabled?: boolean } = {},
) {
  const { enabled = true } = options;
  const q = debouncedSearch.trim();
  const filter = filterForKind(kind, q);

  return useInfiniteQuery({
    queryKey: lilyPrtyEntityQueryKeys.infinite(kind, q),
    queryFn: async ({ pageParam }) => {
      const body = {
        pageNumber: pageParam,
        pageSize: PAGE_SIZE,
        sortOrder: "ASC" as const,
        filter,
      };
      switch (kind) {
        case "PROJECT":
          return postPrtyProjectsPageable(body);
        case "BUILDING":
          return postPrtyBuildingsPageable(body);
        case "FLOOR":
          return postPrtyFloorsPageable(body);
        case "UNIT":
          return postPrtyUnitsPageable(body);
        default:
          return { items: [], meta: null };
      }
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      const loadedPages = allPages.length;
      const meta = lastPage.meta;
      if (meta?.totalPages != null && loadedPages >= meta.totalPages) {
        return undefined;
      }
      if (lastPage.items.length === 0) return undefined;
      if (meta?.totalPages == null && lastPage.items.length < PAGE_SIZE) {
        return undefined;
      }
      return loadedPages + 1;
    },
    enabled,
  });
}
