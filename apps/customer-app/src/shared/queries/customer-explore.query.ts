import { useQuery } from "@tanstack/react-query";
import { customerExploreService } from "@customer-app/shared/services/customer-explore.service";
import { customerKeys } from "./customer.query-keys";

export function useExploreSpaces(options: { enabled?: boolean } = {}) {
  const { enabled = true } = options;
  return useQuery({
    queryKey: customerKeys.explore.list(),
    queryFn: () => customerExploreService.listSpaces(),
    enabled,
  });
}

export function useExploreSpace(
  unitId: string | undefined,
  options: { enabled?: boolean } = {},
) {
  const { enabled = true } = options;
  const id = String(unitId ?? "");
  return useQuery({
    queryKey: customerKeys.explore.detail(id),
    queryFn: () => customerExploreService.getSpaceById(id),
    enabled: enabled && id.trim().length > 0,
  });
}

export function useExploreUnitImageUrls(
  unitId: string | undefined,
  options: { enabled?: boolean } = {},
) {
  const { enabled = true } = options;
  const id = String(unitId ?? "");
  return useQuery({
    queryKey: customerKeys.explore.unitImages(id),
    queryFn: () => customerExploreService.getUnitImageUrls(id),
    enabled: enabled && id.trim().length > 0,
  });
}
