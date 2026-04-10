import { useQuery } from "@tanstack/react-query";
import { customerFloorCatalogService } from "@customer-app/shared/services/customer-floor-catalog.service";
import { customerKeys } from "./customer.query-keys";

export function useCustomerFloorCatalog(options: { enabled?: boolean } = {}) {
  const { enabled = true } = options;
  return useQuery({
    queryKey: customerKeys.floorCatalog.all(),
    queryFn: () => customerFloorCatalogService.load(),
    enabled,
  });
}
