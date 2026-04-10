import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import { useCustomerFloorCatalog } from "@customer-app/shared/queries/customer-floor-catalog.query";
import type { LoadedFloorTab } from "../lib/prty-floor-plan-loader";

export function usePrtyFloorCatalog() {
  const query = useCustomerFloorCatalog();
  const floors = (query.data?.floors ?? []) as LoadedFloorTab[];
  const facilities = query.data?.facilities ?? [];
  const buildingsById = query.data?.buildingsById ?? new Map();
  const loading = query.isPending;
  const error = query.isError ? extractApiErrorMessage(query.error) : null;

  return {
    floors,
    facilities,
    buildingsById,
    loading,
    error,
    reload: () => query.refetch(),
  };
}

export type { LoadedFloorTab };
