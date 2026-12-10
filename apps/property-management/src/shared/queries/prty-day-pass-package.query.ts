import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import { prtyKeys } from "@property-management/shared/queries/prty.query-keys";
import { prtyDayPassPackageService } from "@property-management/shared/services/prty-day-pass-package.service";
import type { DayPassPackageReplaceRequest } from "@property-management/shared/types/prty-api.types";

export const usePrtyDayPassPackages = (
  unitId: number | undefined,
  options: { enabled?: boolean } = {},
) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.dayPassPackages.byUnit(unitId ?? -1),
    queryFn: () => prtyDayPassPackageService.listByUnit(unitId!),
    enabled: enabled && unitId !== undefined && Number.isFinite(unitId),
  });
};

export const useReplacePrtyDayPassPackages = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { unitId: number; body: DayPassPackageReplaceRequest }) =>
      prtyDayPassPackageService.replaceForUnit(args.unitId, args.body),
    onSuccess: (_data, args) => {
      void qc.invalidateQueries({
        queryKey: prtyKeys.dayPassPackages.byUnit(args.unitId),
      });
    },
    onError: (error: Error) => {
      showToast.error({
        title: "Failed to save day pass packages",
        description: error.message,
      });
    },
  });
};
