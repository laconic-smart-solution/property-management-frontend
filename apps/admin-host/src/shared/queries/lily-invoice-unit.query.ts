import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import { lilyInvoiceUnitService } from "@/shared/services/lily-invoice-unit.service";
import type { LilyInvoiceUnitCreateRequest } from "@/shared/types/lily-invoice-unit.types";

export const lilyInvoiceUnitQueryKeys = {
  root: ["lily", "invoice-units"] as const,
  list: () => [...lilyInvoiceUnitQueryKeys.root, "list"] as const,
};

export function useLilyInvoiceUnits(options: { enabled?: boolean } = {}) {
  const { enabled = true } = options;
  return useQuery({
    queryKey: lilyInvoiceUnitQueryKeys.list(),
    queryFn: () => lilyInvoiceUnitService.getAll(),
    enabled,
    staleTime: 60_000,
  });
}

export function useCreateLilyInvoiceUnit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: LilyInvoiceUnitCreateRequest) =>
      lilyInvoiceUnitService.create(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: lilyInvoiceUnitQueryKeys.root });
      showToast.success({ title: "Invoice unit created" });
    },
  });
}
