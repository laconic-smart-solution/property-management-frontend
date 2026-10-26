import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import { prtyKeys } from "@property-management/shared/queries/prty.query-keys";
import { prtyUnitService } from "@property-management/shared/services/prty-unit.service";
import type {
  PrtyUnitCreateRequest,
  PrtyUnitPageRequest,
  PrtyUnitUpdateRequest,
} from "@property-management/shared/types/prty-api.types";

export const usePrtyUnitsPage = (
  body: PrtyUnitPageRequest,
  options: { enabled?: boolean } = {},
) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.units.page(JSON.stringify(body)),
    queryFn: () => prtyUnitService.page(body),
    enabled,
    placeholderData: keepPreviousData,
  });
};

export const usePrtyUnits = (options: { enabled?: boolean } = {}) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.units.list(),
    queryFn: () => prtyUnitService.getAll(),
    enabled,
  });
};

export const usePrtyUnit = (id: number | undefined, options: { enabled?: boolean } = {}) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.units.detail(id ?? -1),
    queryFn: () => prtyUnitService.getById(id!),
    enabled: enabled && id !== undefined && Number.isFinite(id),
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
};

export const useCreatePrtyUnit = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PrtyUnitCreateRequest) => prtyUnitService.create(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: prtyKeys.units.all() });
      showToast.success({ title: "Unit created" });
    },
  });
};

export const useUpdatePrtyUnit = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: number; body: PrtyUnitUpdateRequest }) =>
      prtyUnitService.update(args.id, args.body),
    onSuccess: (_data, args) => {
      void qc.invalidateQueries({ queryKey: prtyKeys.units.all() });
      void qc.invalidateQueries({ queryKey: prtyKeys.units.detail(args.id) });
      showToast.success({ title: "Unit updated" });
    },
  });
};

export const useDeletePrtyUnit = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => prtyUnitService.delete(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: prtyKeys.units.all() });
      void qc.invalidateQueries({ queryKey: prtyKeys.floors.all() });
      void qc.invalidateQueries({ queryKey: ["room-availability"] });
      showToast.success({ title: "Unit deleted" });
    },
  });
};
