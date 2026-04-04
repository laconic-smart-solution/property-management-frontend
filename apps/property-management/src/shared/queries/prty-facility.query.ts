import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import { prtyKeys } from "@property-management/shared/queries/prty.query-keys";
import { prtyFacilityService } from "@property-management/shared/services/prty-facility.service";
import type {
  PrtyFacilityCreateRequest,
  PrtyFacilityUpdateRequest,
} from "@property-management/shared/types/prty-api.types";

export const usePrtyFacilities = (options: { enabled?: boolean } = {}) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.facilities.list(),
    queryFn: () => prtyFacilityService.getAll(),
    enabled,
  });
};

export const usePrtyFacility = (id: number | undefined, options: { enabled?: boolean } = {}) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.facilities.detail(id ?? -1),
    queryFn: () => prtyFacilityService.getById(id!),
    enabled: enabled && id !== undefined && Number.isFinite(id),
  });
};

export const useCreatePrtyFacility = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PrtyFacilityCreateRequest) => prtyFacilityService.create(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: prtyKeys.facilities.all() });
      showToast.success({ title: "Facility created" });
    },
  });
};

export const useUpdatePrtyFacility = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: number; body: PrtyFacilityUpdateRequest }) =>
      prtyFacilityService.update(args.id, args.body),
    onSuccess: (_data, args) => {
      void qc.invalidateQueries({ queryKey: prtyKeys.facilities.all() });
      void qc.invalidateQueries({ queryKey: prtyKeys.facilities.detail(args.id) });
      showToast.success({ title: "Facility updated" });
    },
  });
};

export const useDeletePrtyFacility = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => prtyFacilityService.delete(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: prtyKeys.facilities.all() });
      showToast.success({ title: "Facility deleted" });
    },
  });
};
