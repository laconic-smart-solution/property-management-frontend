import { useEffect, useState } from "react";
import { prtyAvailabilityService } from "../services/prty-availability.service";
import type {
  AvailabilityQueryParams,
  AvailabilityResponseDto,
} from "../types/prty-availability-api.types";

type AsyncState<T> = { data: T | null; isLoading: boolean; error: string | null };

export function usePrtyAvailability(params: AvailabilityQueryParams, enabled = true) {
  const [state, setState] = useState<AsyncState<AvailabilityResponseDto>>({
    data: null,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    if (!enabled || !params.date) {
      setState({ data: null, isLoading: false, error: null });
      return;
    }
    let active = true;
    setState((prev) => ({ ...prev, isLoading: true, error: null }));
    prtyAvailabilityService
      .getAvailability(params)
      .then((data) => {
        if (!active) return;
        setState({ data, isLoading: false, error: null });
      })
      .catch((err: unknown) => {
        if (!active) return;
        const message =
          err instanceof Error ? err.message : "Failed to load room availability";
        setState({ data: null, isLoading: false, error: message });
      });
    return () => {
      active = false;
    };
  }, [
    enabled,
    params.date,
    params.projectId,
    params.buildingId,
    params.floorId,
    params.unitType,
    params.status,
  ]);

  return state;
}
