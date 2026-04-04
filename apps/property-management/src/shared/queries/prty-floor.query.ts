import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import { prtyKeys } from "@property-management/shared/queries/prty.query-keys";
import { prtyFloorService } from "@property-management/shared/services/prty-floor.service";
import type {
  PrtyFloorCreateRequest,
  PrtyFloorPageRequest,
  PrtyFloorUpdateRequest,
} from "@property-management/shared/types/prty-api.types";

export const usePrtyFloorsPage = (
  body: PrtyFloorPageRequest,
  options: { enabled?: boolean } = {},
) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.floors.page(JSON.stringify(body)),
    queryFn: () => prtyFloorService.page(body),
    enabled,
    placeholderData: keepPreviousData,
  });
};

export const usePrtyFloors = (options: { enabled?: boolean } = {}) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.floors.list(),
    queryFn: () => prtyFloorService.getAll(),
    enabled,
  });
};

export const usePrtyFloor = (id: number | undefined, options: { enabled?: boolean } = {}) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.floors.detail(id ?? -1),
    queryFn: () => prtyFloorService.getById(id!),
    enabled: enabled && id !== undefined && Number.isFinite(id),
  });
};

export const useCreatePrtyFloor = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PrtyFloorCreateRequest) => prtyFloorService.create(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: prtyKeys.floors.all() });
      showToast.success({ title: "Floor created" });
    },
  });
};

export const useUpdatePrtyFloor = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: number; body: PrtyFloorUpdateRequest }) =>
      prtyFloorService.update(args.id, args.body),
    onSuccess: (_data, args) => {
      void qc.invalidateQueries({ queryKey: prtyKeys.floors.all() });
      void qc.invalidateQueries({ queryKey: prtyKeys.floors.detail(args.id) });
      showToast.success({ title: "Floor updated" });
    },
  });
};

export const useDeletePrtyFloor = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => prtyFloorService.delete(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: prtyKeys.floors.all() });
      showToast.success({ title: "Floor deleted" });
    },
  });
};
