import { useEffect, useState } from "react";
import { contractSummaryService } from "../services/contract-summary.service";
import type { ContractSummaryDto } from "../types/contract-summary-api.types";

type UseContractSummaryState = {
  data: ContractSummaryDto | null;
  isLoading: boolean;
  error: string | null;
};

export function useContractSummary() {
  const [state, setState] = useState<UseContractSummaryState>({
    data: null,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    let active = true;
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    contractSummaryService
      .summary()
      .then((data) => {
        if (!active) return;
        setState({
          data,
          isLoading: false,
          error: null,
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message =
          error instanceof Error ? error.message : "Failed to load contract summary";
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: message,
        }));
      });

    return () => {
      active = false;
    };
  }, []);

  return state;
}
