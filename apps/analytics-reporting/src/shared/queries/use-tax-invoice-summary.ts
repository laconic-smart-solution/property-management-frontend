import { useEffect, useState } from "react";
import {
  getPreviousAnalyticsPeriod,
  taxInvoiceSummaryFilter,
} from "../lib/billing-analytics";
import { invcTaxInvoiceService } from "../services/invc-tax-invoice.service";
import type { TaxInvoiceSummaryDto } from "../types/invc-tax-invoice-api.types";

type UseTaxInvoiceSummaryState = {
  current: TaxInvoiceSummaryDto | null;
  previous: TaxInvoiceSummaryDto | null;
  isLoading: boolean;
  error: string | null;
};

function defaultDateWindow() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const lastDay = new Date(y, now.getMonth() + 1, 0).getDate();
  return {
    startDate: `${y}-${m}-01`,
    endDate: `${y}-${m}-${String(lastDay).padStart(2, "0")}`,
  };
}

export function useTaxInvoiceSummary(
  startDate = defaultDateWindow().startDate,
  endDate = defaultDateWindow().endDate,
  comparePrevious = false,
) {
  const [state, setState] = useState<UseTaxInvoiceSummaryState>({
    current: null,
    previous: null,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    let active = true;
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    const currentFilter = taxInvoiceSummaryFilter(startDate, endDate);
    const prevPeriod = getPreviousAnalyticsPeriod(startDate, endDate);
    const previousFilter = taxInvoiceSummaryFilter(prevPeriod.startDate, prevPeriod.endDate);

    const requests: Promise<TaxInvoiceSummaryDto>[] = [
      invcTaxInvoiceService.summary(currentFilter),
    ];
    if (comparePrevious) {
      requests.push(invcTaxInvoiceService.summary(previousFilter));
    }

    Promise.all(requests)
      .then(([current, previous]) => {
        if (!active) return;
        setState({
          current,
          previous: comparePrevious ? (previous ?? null) : null,
          isLoading: false,
          error: null,
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = error instanceof Error ? error.message : "Failed to load billing summary";
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: message,
        }));
      });

    return () => {
      active = false;
    };
  }, [startDate, endDate, comparePrevious]);

  return state;
}
