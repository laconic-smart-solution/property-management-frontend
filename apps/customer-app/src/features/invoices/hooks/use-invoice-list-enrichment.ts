import { useCallback, useMemo } from "react";
import { useQueries } from "@tanstack/react-query";
import type { CustomerTaxInvoiceListItem } from "@customer-app/shared/services/customer-invoice.service";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";
import {
  buildInvoiceListLabels,
  fetchInvoiceRowEnrichment,
  type InvoiceListLabelContext,
} from "../lib/invoice-list-labels";

function enrichmentCacheKey(entityType: string, entityId: number): string {
  return `${entityType.trim().toUpperCase()}:${entityId}`;
}

export function useInvoiceListEnrichment(rows: CustomerTaxInvoiceListItem[]) {
  const enrichmentTargets = useMemo(() => {
    const seen = new Set<string>();
    const targets: Array<{
      cacheKey: string;
      entityType: string;
      entityId: number;
      bookingReference?: string;
    }> = [];

    for (const row of rows) {
      const entityType = row.sourceEntityType?.trim();
      const entityId = row.entityId;
      if (!entityType || entityId == null || entityId <= 0) continue;
      const cacheKey = enrichmentCacheKey(entityType, entityId);
      if (seen.has(cacheKey)) continue;
      seen.add(cacheKey);
      targets.push({
        cacheKey,
        entityType,
        entityId,
        bookingReference: row.bookingReference,
      });
    }
    return targets;
  }, [rows]);

  const enrichmentQueries = useQueries({
    queries: enrichmentTargets.map((target) => ({
      queryKey: customerKeys.invoices.enrichment(
        target.entityType,
        target.entityId,
      ),
      queryFn: () =>
        fetchInvoiceRowEnrichment(
          target.entityType,
          target.entityId,
          target.bookingReference,
        ),
      staleTime: 60_000,
    })),
  });

  const enrichmentByKey = useMemo(() => {
    const map: Record<string, Awaited<ReturnType<typeof fetchInvoiceRowEnrichment>>> = {};
    enrichmentTargets.forEach((target, index) => {
      const data = enrichmentQueries[index]?.data;
      if (data) {
        map[target.cacheKey] = data;
      }
    });
    return map;
  }, [enrichmentTargets, enrichmentQueries]);

  const isLoading = enrichmentQueries.some((query) => query.isPending);

  const labelsForRow = useCallback(
    (row: CustomerTaxInvoiceListItem): InvoiceListLabelContext => {
      const entityType = row.sourceEntityType?.trim();
      const entityId = row.entityId;
      const enrichment =
        entityType && entityId != null && entityId > 0
          ? enrichmentByKey[enrichmentCacheKey(entityType, entityId)]
          : undefined;
      return buildInvoiceListLabels(row, enrichment);
    },
    [enrichmentByKey],
  );

  return { labelsForRow, isLoading };
}
