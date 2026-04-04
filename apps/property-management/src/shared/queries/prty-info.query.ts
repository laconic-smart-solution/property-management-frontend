import { useQuery } from "@tanstack/react-query";
import { prtyKeys } from "@property-management/shared/queries/prty.query-keys";
import { prtyInfoService } from "@property-management/shared/services/prty-info.service";

export const usePrtyInfo = (options: { enabled?: boolean } = {}) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.info(),
    queryFn: () => prtyInfoService.getInfo(),
    enabled,
  });
};
