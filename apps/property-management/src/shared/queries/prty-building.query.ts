import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import { prtyKeys } from "@property-management/shared/queries/prty.query-keys";
import { prtyBuildingService } from "@property-management/shared/services/prty-building.service";
import type {
  PrtyBuildingCreateRequest,
  PrtyBuildingPageRequest,
  PrtyBuildingUpdateRequest,
} from "@property-management/shared/types/prty-api.types";

export const usePrtyBuildingsPage = (
  body: PrtyBuildingPageRequest,
  options: { enabled?: boolean } = {},
) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.buildings.page(JSON.stringify(body)),
    queryFn: () => prtyBuildingService.page(body),
    enabled,
    placeholderData: keepPreviousData,
  });
};

export const usePrtyBuildings = (options: { enabled?: boolean } = {}) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.buildings.list(),
    queryFn: () => prtyBuildingService.getAll(),
    enabled,
  });
};

export const usePrtyBuilding = (id: number | undefined, options: { enabled?: boolean } = {}) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.buildings.detail(id ?? -1),
    queryFn: () => prtyBuildingService.getById(id!),
    enabled: enabled && id !== undefined && Number.isFinite(id),
  });
};

export const useCreatePrtyBuilding = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PrtyBuildingCreateRequest) => prtyBuildingService.create(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: prtyKeys.buildings.all() });
      showToast.success({ title: "Building created" });
    },
  });
};

export const useUpdatePrtyBuilding = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: PrtyBuildingUpdateRequest }) =>
      prtyBuildingService.update(id, body),
    onSuccess: (_data, { id }) => {
      void qc.invalidateQueries({ queryKey: prtyKeys.buildings.all() });
      void qc.invalidateQueries({ queryKey: prtyKeys.buildings.detail(id) });
      showToast.success({ title: "Building updated" });
    },
  });
};

export const useDeletePrtyBuilding = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => prtyBuildingService.delete(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: prtyKeys.buildings.all() });
      showToast.success({ title: "Building deleted" });
    },
  });
};
