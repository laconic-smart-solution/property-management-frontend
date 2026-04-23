import type { QueryClient } from "@tanstack/react-query";
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import { documentManagerKeys } from "@repo/document-manager";
import { prtyKeys } from "@property-management/shared/queries/prty.query-keys";
import { prtyDocumentTypeService } from "@property-management/shared/services/prty-document-type.service";
import type {
  PrtyDocumentTypeCreateRequest,
  PrtyDocumentTypePageRequest,
  PrtyDocumentTypeUpdateRequest,
} from "@property-management/shared/types/prty-api.types";

const DOCUMENT_TYPE_PAGE_SIZE = 20;

function invalidateDocumentManagerQueries(qc: QueryClient) {
  void qc.invalidateQueries({ queryKey: documentManagerKeys.all });
}

export function usePrtyDocumentTypes(options: { enabled?: boolean } = {}) {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.documentTypes.list(),
    queryFn: () => prtyDocumentTypeService.getAll(),
    enabled,
  });
}

export function usePrtyDocumentTypesPage(
  body: PrtyDocumentTypePageRequest,
  options: { enabled?: boolean } = {},
) {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.documentTypes.page(JSON.stringify(body)),
    queryFn: () => prtyDocumentTypeService.page(body),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function usePrtyDocumentTypesInfiniteSearch(
  debouncedNameQuery: string,
  options: { enabled?: boolean } = {},
) {
  const { enabled = true } = options;
  const q = debouncedNameQuery.trim();
  return useInfiniteQuery({
    queryKey: prtyKeys.documentTypes.infinite(q),
    queryFn: ({ pageParam }) =>
      prtyDocumentTypeService.page({
        pageNumber: pageParam,
        pageSize: DOCUMENT_TYPE_PAGE_SIZE,
        filter: q ? { type: q } : undefined,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.data.length < DOCUMENT_TYPE_PAGE_SIZE) return undefined;
      return allPages.length + 1;
    },
    enabled,
  });
}

export const useCreatePrtyDocumentType = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PrtyDocumentTypeCreateRequest) =>
      prtyDocumentTypeService.create(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: prtyKeys.documentTypes.all() });
      invalidateDocumentManagerQueries(qc);
      showToast.success({ title: "Document type created" });
    },
  });
};

export const useUpdatePrtyDocumentType = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: number; body: PrtyDocumentTypeUpdateRequest }) =>
      prtyDocumentTypeService.update(args.id, args.body),
    onSuccess: (_d, args) => {
      void qc.invalidateQueries({ queryKey: prtyKeys.documentTypes.all() });
      void qc.invalidateQueries({
        queryKey: prtyKeys.documentTypes.detail(args.id),
      });
      invalidateDocumentManagerQueries(qc);
      showToast.success({ title: "Document type updated" });
    },
  });
};

export const useDeletePrtyDocumentType = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => prtyDocumentTypeService.delete(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: prtyKeys.documentTypes.all() });
      invalidateDocumentManagerQueries(qc);
      showToast.success({ title: "Document type removed" });
    },
  });
};
