import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import { tnntKeys } from "@tenant-management/shared/queries/tnnt.query-keys";
import { tnntOccupancyService } from "@tenant-management/shared/services/tnnt-occupancy.service";
import type { TnntOccupancyCreateRequest } from "@tenant-management/shared/types/tnnt-api.types";

export const useTnntOccupancies = (
  customerId: number | undefined,
  options: { enabled?: boolean } = {},
) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: tnntKeys.occupancies.byCustomer(customerId ?? -1),
    queryFn: () => tnntOccupancyService.listByCustomer(customerId!),
    enabled: enabled && customerId !== undefined && Number.isFinite(customerId),
  });
};

export const useCreateTnntOccupancy = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: TnntOccupancyCreateRequest) => tnntOccupancyService.create(body),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({
        queryKey: tnntKeys.occupancies.byCustomer(vars.customerId),
      });
      showToast.success({ title: "Occupancy added" });
    },
  });
};

export const useDeleteTnntOccupancy = (customerId: number | undefined) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => tnntOccupancyService.delete(id),
    onSuccess: () => {
      if (customerId !== undefined) {
        void qc.invalidateQueries({
          queryKey: tnntKeys.occupancies.byCustomer(customerId),
        });
      }
      showToast.success({ title: "Occupancy removed" });
    },
  });
};
