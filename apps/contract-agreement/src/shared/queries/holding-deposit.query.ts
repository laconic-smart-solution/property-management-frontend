import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  addHoldingDepositExtension,
  convertHoldingDeposit,
  createHoldingDeposit,
  forfeitHoldingDeposit,
  getHoldingDepositById,
  getSuggestedHoldingDepositDocumentRef,
  pageHoldingDeposits,
  submitHoldingDeposit,
  updateHoldingDeposit,
} from "@contract-agreement/shared/api/holding-deposit-api";
import type {
  HoldingDepositConvertBody,
  HoldingDepositExtensionCreateBody,
  HoldingDepositForfeitBody,
  HoldingDepositPageRequest,
  HoldingDepositUpsertBody,
} from "@contract-agreement/shared/types/holding-deposit.types";

export const holdingDepositQueryKeys = {
  root: ["holding-deposit"] as const,
  page: (body: HoldingDepositPageRequest) =>
    [...holdingDepositQueryKeys.root, "page", JSON.stringify(body)] as const,
  detail: (id: number | null | undefined) =>
    [...holdingDepositQueryKeys.root, "detail", id ?? null] as const,
  suggestedDocumentRef: () =>
    [...holdingDepositQueryKeys.root, "suggested-document-ref"] as const,
};

function invalidateLists(qc: ReturnType<typeof useQueryClient>) {
  void qc.invalidateQueries({
    queryKey: [...holdingDepositQueryKeys.root, "page"],
  });
}

export function useHoldingDepositPage(body: HoldingDepositPageRequest) {
  return useQuery({
    queryKey: holdingDepositQueryKeys.page(body),
    queryFn: () => pageHoldingDeposits(body),
  });
}

export function useHoldingDepositDetail(id: number | null | undefined) {
  return useQuery({
    queryKey: holdingDepositQueryKeys.detail(id),
    queryFn: () => getHoldingDepositById(id!),
    enabled: id != null && id > 0,
  });
}

export function useSuggestedHoldingDepositDocumentRef(options: { enabled?: boolean } = {}) {
  const { enabled = true } = options;
  return useQuery({
    queryKey: holdingDepositQueryKeys.suggestedDocumentRef(),
    enabled,
    queryFn: () => getSuggestedHoldingDepositDocumentRef(),
    staleTime: 30_000,
  });
}

export function useCreateHoldingDeposit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: HoldingDepositUpsertBody) => createHoldingDeposit(body),
    onSuccess: () => {
      invalidateLists(qc);
    },
  });
}

export function useUpdateHoldingDeposit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: number; body: HoldingDepositUpsertBody }) =>
      updateHoldingDeposit(args.id, args.body),
    onSuccess: (_data, args) => {
      invalidateLists(qc);
      void qc.invalidateQueries({ queryKey: holdingDepositQueryKeys.detail(args.id) });
    },
  });
}

export function useSubmitHoldingDeposit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => submitHoldingDeposit(id),
    onSuccess: (data) => {
      invalidateLists(qc);
      void qc.invalidateQueries({ queryKey: holdingDepositQueryKeys.detail(data.id) });
    },
  });
}

export function useAddHoldingDepositExtension() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: number; body: HoldingDepositExtensionCreateBody }) =>
      addHoldingDepositExtension(args.id, args.body),
    onSuccess: (data) => {
      invalidateLists(qc);
      void qc.invalidateQueries({ queryKey: holdingDepositQueryKeys.detail(data.id) });
    },
  });
}

export function useConvertHoldingDeposit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: number; body: HoldingDepositConvertBody }) =>
      convertHoldingDeposit(args.id, args.body),
    onSuccess: (data) => {
      invalidateLists(qc);
      void qc.invalidateQueries({ queryKey: holdingDepositQueryKeys.detail(data.id) });
    },
  });
}

export function useForfeitHoldingDeposit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: number; body?: HoldingDepositForfeitBody }) =>
      forfeitHoldingDeposit(args.id, args.body ?? {}),
    onSuccess: (data) => {
      invalidateLists(qc);
      void qc.invalidateQueries({ queryKey: holdingDepositQueryKeys.detail(data.id) });
    },
  });
}
