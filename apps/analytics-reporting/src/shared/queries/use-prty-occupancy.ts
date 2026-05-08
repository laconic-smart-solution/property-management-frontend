import { useEffect, useState } from "react";
import { prtyOccupancyService } from "../services/prty-occupancy.service";
import type { OccupancyLiveResponseDto, OccupancyTimeseriesResponseDto } from "../types/prty-occupancy-api.types";

type AsyncState<T> = { data: T | null; isLoading: boolean; error: string | null };

export function usePrtyOccupancyLive(enabled = true) {
  const [state, setState] = useState<AsyncState<OccupancyLiveResponseDto>>({
    data: null,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    if (!enabled) {
      setState({ data: null, isLoading: false, error: null });
      return;
    }
    let active = true;
    setState((prev) => ({ ...prev, isLoading: true, error: null }));
    prtyOccupancyService
      .live()
      .then((data) => {
        if (!active) return;
        setState({ data, isLoading: false, error: null });
      })
      .catch((err: unknown) => {
        if (!active) return;
        const message = err instanceof Error ? err.message : "Failed to load occupancy";
        setState({ data: null, isLoading: false, error: message });
      });
    return () => {
      active = false;
    };
  }, [enabled]);

  return state;
}

export function usePrtyOccupancyTimeseries(
  params: { startDate: string; endDate: string; projectId?: number; buildingId?: number },
  enabled = true,
) {
  const [state, setState] = useState<AsyncState<OccupancyTimeseriesResponseDto>>({
    data: null,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    if (!enabled || !params.startDate || !params.endDate) {
      setState({ data: null, isLoading: false, error: null });
      return;
    }
    let active = true;
    setState((prev) => ({ ...prev, isLoading: true, error: null }));
    prtyOccupancyService
      .timeseries(params)
      .then((data) => {
        if (!active) return;
        setState({ data, isLoading: false, error: null });
      })
      .catch((err: unknown) => {
        if (!active) return;
        const message = err instanceof Error ? err.message : "Failed to load occupancy trend";
        setState({ data: null, isLoading: false, error: message });
      });
    return () => {
      active = false;
    };
  }, [enabled, params.startDate, params.endDate, params.projectId, params.buildingId]);

  return state;
}
