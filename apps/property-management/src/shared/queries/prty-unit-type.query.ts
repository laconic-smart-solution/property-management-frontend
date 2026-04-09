import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import { prtyKeys } from "@property-management/shared/queries/prty.query-keys";
import { prtyUnitTypeService } from "@property-management/shared/services/prty-unit-type.service";
import type {
  PrtyUnitTypeCreateRequest,
  PrtyUnitTypePageRequest,
  PrtyUnitTypeUpdateRequest,
} from "@property-management/shared/types/prty-api.types";

const UNIT_TYPE_PAGE_SIZE = 20;

export function usePrtyUnitTypes(options: { enabled?: boolean } = {}) {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.unitTypes.list(),
    queryFn: () => prtyUnitTypeService.getAll(),
    enabled,
  });
}

export function usePrtyUnitTypesPage(
  body: PrtyUnitTypePageRequest,
  options: { enabled?: boolean } = {},
) {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.unitTypes.page(JSON.stringify(body)),
    queryFn: () => prtyUnitTypeService.page(body),
    enabled,
    placeholderData: keepPreviousData,
  });
}

/** Server-side name search (`filter.type`) with accumulated pages for combobox + “View more”. */
export function usePrtyUnitTypesInfiniteSearch(
  debouncedNameQuery: string,
  options: { enabled?: boolean } = {},
) {
  const { enabled = true } = options;
  const q = debouncedNameQuery.trim();
  return useInfiniteQuery({
    queryKey: prtyKeys.unitTypes.infinite(q),
    queryFn: ({ pageParam }) =>
      prtyUnitTypeService.page({
        pageNumber: pageParam,
        pageSize: UNIT_TYPE_PAGE_SIZE,
        filter: q ? { type: q } : undefined,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.data.length < UNIT_TYPE_PAGE_SIZE) return undefined;
      return allPages.length + 1;
    },
    enabled,
  });
}

export const useCreatePrtyUnitType = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PrtyUnitTypeCreateRequest) =>
      prtyUnitTypeService.create(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: prtyKeys.unitTypes.all() });
      showToast.success({ title: "Unit type created" });
    },
  });
};

export const useUpdatePrtyUnitType = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: number; body: PrtyUnitTypeUpdateRequest }) =>
      prtyUnitTypeService.update(args.id, args.body),
    onSuccess: (_d, args) => {
      void qc.invalidateQueries({ queryKey: prtyKeys.unitTypes.all() });
      void qc.invalidateQueries({
        queryKey: prtyKeys.unitTypes.detail(args.id),
      });
      showToast.success({ title: "Unit type updated" });
    },
  });
};

export const useDeletePrtyUnitType = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => prtyUnitTypeService.delete(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: prtyKeys.unitTypes.all() });
      showToast.success({ title: "Unit type deleted" });
    },
  });
};
